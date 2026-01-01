from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import jwt
import bcrypt
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'henu_secret_key')
JWT_ALGORITHM = "HS256"

# Stripe settings
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer(auto_error=False)

# ============== MODELS ==============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: str
    address: Optional[str] = ""

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    phone: str
    address: str
    is_admin: bool = False

class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    category: str
    image_url: str
    available: bool = True

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    image_url: Optional[str] = None
    available: Optional[bool] = None

class ProductResponse(BaseModel):
    id: str
    name: str
    description: str
    price: float
    category: str
    image_url: str
    available: bool

class CartItem(BaseModel):
    product_id: str
    quantity: int

class OrderCreate(BaseModel):
    items: List[CartItem]
    delivery_type: str  # "pickup" or "delivery"
    delivery_address: Optional[str] = ""
    payment_method: str  # "cash" or "stripe"
    notes: Optional[str] = ""

class OrderResponse(BaseModel):
    id: str
    user_id: str
    items: List[dict]
    total: float
    delivery_type: str
    delivery_address: str
    payment_method: str
    payment_status: str
    order_status: str
    notes: str
    created_at: str

class CheckoutRequest(BaseModel):
    order_id: str
    origin_url: str

# ============== AUTH HELPERS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, is_admin: bool = False) -> str:
    payload = {
        "user_id": user_id,
        "is_admin": is_admin,
        "exp": datetime.now(timezone.utc).timestamp() + 86400 * 7  # 7 days
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="No autorizado")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Usuario no encontrado")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

async def get_admin_user(user: dict = Depends(get_current_user)):
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Acceso denegado. Solo administradores.")
    return user

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="El email ya está registrado")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "phone": user_data.phone,
        "address": user_data.address or "",
        "is_admin": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_id)
    return {"token": token, "user": UserResponse(**user_doc).model_dump()}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Email o contraseña incorrectos")
    
    token = create_token(user["id"], user.get("is_admin", False))
    return {"token": token, "user": UserResponse(**user).model_dump()}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(**user)

@api_router.put("/auth/profile")
async def update_profile(
    name: Optional[str] = None,
    phone: Optional[str] = None,
    address: Optional[str] = None,
    user: dict = Depends(get_current_user)
):
    updates = {}
    if name: updates["name"] = name
    if phone: updates["phone"] = phone
    if address is not None: updates["address"] = address
    
    if updates:
        await db.users.update_one({"id": user["id"]}, {"$set": updates})
    
    updated_user = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    return UserResponse(**updated_user)

# ============== PRODUCTS ROUTES ==============

@api_router.get("/products", response_model=List[ProductResponse])
async def get_products(category: Optional[str] = None):
    query = {}
    if category:
        query["category"] = category
    products = await db.products.find(query, {"_id": 0}).to_list(100)
    return products

@api_router.get("/products/{product_id}", response_model=ProductResponse)
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return product

@api_router.post("/admin/products", response_model=ProductResponse)
async def create_product(product: ProductCreate, admin: dict = Depends(get_admin_user)):
    product_id = str(uuid.uuid4())
    product_doc = {
        "id": product_id,
        **product.model_dump()
    }
    await db.products.insert_one(product_doc)
    return ProductResponse(**product_doc)

@api_router.put("/admin/products/{product_id}", response_model=ProductResponse)
async def update_product(product_id: str, product: ProductUpdate, admin: dict = Depends(get_admin_user)):
    existing = await db.products.find_one({"id": product_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    
    updates = {k: v for k, v in product.model_dump().items() if v is not None}
    if updates:
        await db.products.update_one({"id": product_id}, {"$set": updates})
    
    updated = await db.products.find_one({"id": product_id}, {"_id": 0})
    return ProductResponse(**updated)

@api_router.delete("/admin/products/{product_id}")
async def delete_product(product_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return {"message": "Producto eliminado"}

# ============== ORDERS ROUTES ==============

@api_router.post("/orders")
async def create_order(order_data: OrderCreate, user: dict = Depends(get_current_user)):
    # Calculate total
    total = 0.0
    items_with_details = []
    
    for item in order_data.items:
        product = await db.products.find_one({"id": item.product_id}, {"_id": 0})
        if not product:
            raise HTTPException(status_code=400, detail=f"Producto {item.product_id} no encontrado")
        if not product.get("available", True):
            raise HTTPException(status_code=400, detail=f"Producto {product['name']} no disponible")
        
        item_total = product["price"] * item.quantity
        total += item_total
        items_with_details.append({
            "product_id": item.product_id,
            "name": product["name"],
            "price": product["price"],
            "quantity": item.quantity,
            "subtotal": item_total
        })
    
    order_id = str(uuid.uuid4())
    order_doc = {
        "id": order_id,
        "user_id": user["id"],
        "items": items_with_details,
        "total": total,
        "delivery_type": order_data.delivery_type,
        "delivery_address": order_data.delivery_address or user.get("address", ""),
        "payment_method": order_data.payment_method,
        "payment_status": "pending",
        "order_status": "pending",
        "notes": order_data.notes or "",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.orders.insert_one(order_doc)
    
    # If cash payment, mark as confirmed
    if order_data.payment_method == "cash":
        await db.orders.update_one({"id": order_id}, {"$set": {"payment_status": "cash_on_delivery", "order_status": "confirmed"}})
        order_doc["payment_status"] = "cash_on_delivery"
        order_doc["order_status"] = "confirmed"
    
    # Get the order from DB to ensure clean response without ObjectId
    created_order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    
    return {"order": created_order, "requires_payment": order_data.payment_method == "stripe"}

@api_router.get("/orders", response_model=List[OrderResponse])
async def get_user_orders(user: dict = Depends(get_current_user)):
    orders = await db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)
    return orders

@api_router.get("/orders/{order_id}", response_model=OrderResponse)
async def get_order(order_id: str, user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": user["id"]}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    return order

@api_router.get("/admin/orders", response_model=List[OrderResponse])
async def get_all_orders(status: Optional[str] = None, admin: dict = Depends(get_admin_user)):
    query = {}
    if status:
        query["order_status"] = status
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@api_router.put("/admin/orders/{order_id}/status")
async def update_order_status(order_id: str, status: str, admin: dict = Depends(get_admin_user)):
    valid_statuses = ["pending", "confirmed", "preparing", "ready", "delivered", "cancelled"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Estado inválido")
    
    result = await db.orders.update_one({"id": order_id}, {"$set": {"order_status": status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    
    return {"message": "Estado actualizado"}

# ============== STRIPE PAYMENT ROUTES ==============

@api_router.post("/payments/checkout")
async def create_checkout(checkout_data: CheckoutRequest, http_request: Request, user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": checkout_data.order_id, "user_id": user["id"]}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    
    if order["payment_status"] == "paid":
        raise HTTPException(status_code=400, detail="Este pedido ya fue pagado")
    
    host_url = checkout_data.origin_url
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    success_url = f"{host_url}/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{host_url}/cart"
    
    checkout_request = CheckoutSessionRequest(
        amount=float(order["total"]),
        currency="mxn",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "order_id": checkout_data.order_id,
            "user_id": user["id"],
            "user_email": user["email"]
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create payment transaction record
    transaction_doc = {
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "order_id": checkout_data.order_id,
        "user_id": user["id"],
        "amount": float(order["total"]),
        "currency": "mxn",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    return {"checkout_url": session.url, "session_id": session.session_id}

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, http_request: Request, user: dict = Depends(get_current_user)):
    host_url = str(http_request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    status = await stripe_checkout.get_checkout_status(session_id)
    
    # Update transaction and order if paid
    if status.payment_status == "paid":
        transaction = await db.payment_transactions.find_one({"session_id": session_id})
        if transaction and transaction.get("payment_status") != "paid":
            await db.payment_transactions.update_one(
                {"session_id": session_id},
                {"$set": {"payment_status": "paid", "updated_at": datetime.now(timezone.utc).isoformat()}}
            )
            await db.orders.update_one(
                {"id": transaction["order_id"]},
                {"$set": {"payment_status": "paid", "order_status": "confirmed"}}
            )
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            order_id = webhook_response.metadata.get("order_id")
            if order_id:
                await db.payment_transactions.update_one(
                    {"session_id": webhook_response.session_id},
                    {"$set": {"payment_status": "paid"}}
                )
                await db.orders.update_one(
                    {"id": order_id},
                    {"$set": {"payment_status": "paid", "order_status": "confirmed"}}
                )
        
        return {"status": "ok"}
    except Exception as e:
        logging.error(f"Webhook error: {e}")
        return {"status": "error"}

# ============== CATEGORIES ROUTE ==============

@api_router.get("/categories")
async def get_categories():
    categories = [
        {"id": "frappes", "name": "Frappes", "image": "https://images.unsplash.com/photo-1717250180243-011d1db559b3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzh8MHwxfHNlYXJjaHwxfHxmcmFwcGUlMjBkcmluayUyMHdoaXBwZWQlMjBjcmVhbXxlbnwwfHx8fDE3NjcyOTEwMDV8MA&ixlib=rb-4.1.0&q=85"},
        {"id": "smoothies", "name": "Smoothies", "image": "https://images.unsplash.com/photo-1622597468620-656aa1f981ea?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHwzfHxmcnVpdCUyMHNtb290aGllJTIwZ2xhc3N8ZW58MHx8fHwxNzY3MjkxMDA2fDA&ixlib=rb-4.1.0&q=85"},
        {"id": "batidos", "name": "Batidos", "image": "https://images.unsplash.com/photo-1689358459793-48a913791616?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHw0fHxtaWxrc2hha2UlMjBjaG9jb2xhdGUlMjBzdHJhd2JlcnJ5fGVufDB8fHx8MTc2NzI5MTAwOHww&ixlib=rb-4.1.0&q=85"},
        {"id": "hamburguesas", "name": "Hamburguesas", "image": "https://images.unsplash.com/photo-1761315412811-4525e421e00b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxnb3VybWV0JTIwYnVyZ2VyJTIwZnJpZXN8ZW58MHx8fHwxNzY3MjkxMDA5fDA&ixlib=rb-4.1.0&q=85"},
        {"id": "hotdogs", "name": "Hot Dogs", "image": "https://images.unsplash.com/photo-1654851979266-dcd5655a747b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHxob3QlMjBkb2clMjBmYXN0JTIwZm9vZHxlbnwwfHx8fDE3NjcyOTEwMTB8MA&ixlib=rb-4.1.0&q=85"}
    ]
    return categories

# ============== SEED DATA ==============

@api_router.post("/seed")
async def seed_data():
    # Check if products exist
    existing = await db.products.count_documents({})
    if existing > 0:
        return {"message": "Datos ya existen"}
    
    products = [
        # Frappes
        {"id": str(uuid.uuid4()), "name": "Frappe Mocha", "description": "Delicioso frappe de chocolate con café espresso", "price": 55.0, "category": "frappes", "image_url": "https://images.unsplash.com/photo-1717250180243-011d1db559b3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzh8MHwxfHNlYXJjaHwxfHxmcmFwcGUlMjBkcmluayUyMHdoaXBwZWQlMjBjcmVhbXxlbnwwfHx8fDE3NjcyOTEwMDV8MA&ixlib=rb-4.1.0&q=85", "available": True},
        {"id": str(uuid.uuid4()), "name": "Frappe Caramelo", "description": "Frappe cremoso con toques de caramelo", "price": 55.0, "category": "frappes", "image_url": "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400", "available": True},
        {"id": str(uuid.uuid4()), "name": "Frappe Vainilla", "description": "Suave frappe de vainilla con crema batida", "price": 55.0, "category": "frappes", "image_url": "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400", "available": True},
        # Smoothies
        {"id": str(uuid.uuid4()), "name": "Smoothie Fresa", "description": "Smoothie refrescante de fresa natural", "price": 55.0, "category": "smoothies", "image_url": "https://images.unsplash.com/photo-1622597468620-656aa1f981ea?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHwzfHxmcnVpdCUyMHNtb290aGllJTIwZ2xhc3N8ZW58MHx8fHwxNzY3MjkxMDA2fDA&ixlib=rb-4.1.0&q=85", "available": True},
        {"id": str(uuid.uuid4()), "name": "Smoothie Mango", "description": "Smoothie tropical de mango fresco", "price": 55.0, "category": "smoothies", "image_url": "https://images.unsplash.com/photo-1546173159-315724a31696?w=400", "available": True},
        {"id": str(uuid.uuid4()), "name": "Smoothie Verde", "description": "Smoothie saludable de espinaca, manzana y jengibre", "price": 55.0, "category": "smoothies", "image_url": "https://images.unsplash.com/photo-1638176066666-ffb2f013c7dd?w=400", "available": True},
        # Batidos
        {"id": str(uuid.uuid4()), "name": "Batido Chocolate", "description": "Cremoso batido de chocolate con leche", "price": 50.0, "category": "batidos", "image_url": "https://images.unsplash.com/photo-1689358459793-48a913791616?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1NzZ8MHwxfHNlYXJjaHw0fHxtaWxrc2hha2UlMjBjaG9jb2xhdGUlMjBzdHJhd2JlcnJ5fGVufDB8fHx8MTc2NzI5MTAwOHww&ixlib=rb-4.1.0&q=85", "available": True},
        {"id": str(uuid.uuid4()), "name": "Batido Fresa", "description": "Batido clásico de fresa con crema", "price": 50.0, "category": "batidos", "image_url": "https://images.unsplash.com/photo-1579954115545-a95591f28bfc?w=400", "available": True},
        {"id": str(uuid.uuid4()), "name": "Batido Oreo", "description": "Batido de galletas Oreo con helado", "price": 50.0, "category": "batidos", "image_url": "https://images.unsplash.com/photo-1568901839119-631418a3910d?w=400", "available": True},
        # Hamburguesas
        {"id": str(uuid.uuid4()), "name": "Hamburguesa Clásica", "description": "Carne de res, lechuga, tomate, cebolla y salsa especial", "price": 80.0, "category": "hamburguesas", "image_url": "https://images.unsplash.com/photo-1761315412811-4525e421e00b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxnb3VybWV0JTIwYnVyZ2VyJTIwZnJpZXN8ZW58MHx8fHwxNzY3MjkxMDA5fDA&ixlib=rb-4.1.0&q=85", "available": True},
        {"id": str(uuid.uuid4()), "name": "Hamburguesa BBQ", "description": "Con tocino crujiente, queso cheddar y salsa BBQ", "price": 80.0, "category": "hamburguesas", "image_url": "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400", "available": True},
        {"id": str(uuid.uuid4()), "name": "Hamburguesa Doble", "description": "Doble carne, doble queso, pepinillos y mostaza", "price": 80.0, "category": "hamburguesas", "image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400", "available": True},
        # Hot Dogs
        {"id": str(uuid.uuid4()), "name": "Hot Dog Clásico", "description": "Salchicha, mostaza, ketchup y cebolla", "price": 40.0, "category": "hotdogs", "image_url": "https://images.unsplash.com/photo-1654851979266-dcd5655a747b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzd8MHwxfHNlYXJjaHwyfHxob3QlMjBkb2clMjBmYXN0JTIwZm9vZHxlbnwwfHx8fDE3NjcyOTEwMTB8MA&ixlib=rb-4.1.0&q=85", "available": True},
        {"id": str(uuid.uuid4()), "name": "Hot Dog Especial", "description": "Con tocino, queso derretido y jalapeños", "price": 40.0, "category": "hotdogs", "image_url": "https://images.unsplash.com/photo-1612392062126-11e72c11e22c?w=400", "available": True},
        {"id": str(uuid.uuid4()), "name": "Hot Dog Mexicano", "description": "Con guacamole, pico de gallo y crema", "price": 40.0, "category": "hotdogs", "image_url": "https://images.unsplash.com/photo-1619740455993-9e612b1af08a?w=400", "available": True},
    ]
    
    await db.products.insert_many(products)
    
    # Create admin user
    admin_exists = await db.users.find_one({"email": "admin@henu.com"})
    if not admin_exists:
        admin_doc = {
            "id": str(uuid.uuid4()),
            "email": "admin@henu.com",
            "password": hash_password("admin123"),
            "name": "Administrador",
            "phone": "0000000000",
            "address": "",
            "is_admin": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_doc)
    
    return {"message": "Datos iniciales creados", "products": len(products)}

# ============== ROOT ==============

@api_router.get("/")
async def root():
    return {"message": "HENU API - Cafetería"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
