import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const CartPage = () => {
  const { items, updateQuantity, removeItem, total, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigate('/auth?redirect=/checkout');
    } else {
      navigate('/checkout');
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen" data-testid="cart-page-empty">
        <div className="bg-secondary px-6 py-4 border-b-2 border-navy">
          <div className="max-w-lg mx-auto flex items-center gap-4">
            <Link to="/menu" className="text-navy" data-testid="back-to-menu">
              <ArrowLeft size={24} />
            </Link>
            <h1 className="font-heading text-2xl text-navy">CARRITO</h1>
          </div>
        </div>
        
        <div className="empty-state py-20">
          <ShoppingBag size={80} className="text-navy/30 mb-4" />
          <h3 className="font-heading text-xl text-navy mb-2">Carrito vacío</h3>
          <p className="text-navy/70 mb-6">¡Agrega productos deliciosos!</p>
          <Link
            to="/menu"
            className="bg-primary text-white px-8 py-3 rounded-full font-bold uppercase btn-henu"
            data-testid="go-to-menu-btn"
          >
            Ver Menú
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="cart-page">
      {/* Header */}
      <div className="bg-secondary px-6 py-4 border-b-2 border-navy">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/menu" className="text-navy" data-testid="back-to-menu">
              <ArrowLeft size={24} />
            </Link>
            <h1 className="font-heading text-2xl text-navy">CARRITO</h1>
          </div>
          <button
            onClick={clearCart}
            className="text-navy/70 text-sm font-bold hover:text-primary transition-colors"
            data-testid="clear-cart-btn"
          >
            Vaciar
          </button>
        </div>
      </div>

      {/* Cart Items */}
      <div className="px-6 py-4 max-w-lg mx-auto">
        <div className="space-y-4">
          {items.map((item, index) => (
            <div
              key={item.product.id}
              className="card-henu flex gap-4 animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
              data-testid={`cart-item-${item.product.id}`}
            >
              <img
                src={item.product.image_url}
                alt={item.product.name}
                className="w-24 h-24 object-cover rounded-lg border-2 border-navy"
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';
                }}
              />
              <div className="flex-1">
                <h3 className="font-bold text-navy mb-1">{item.product.name}</h3>
                <p className="font-heading text-primary text-lg">
                  ${item.product.price.toFixed(2)}
                </p>
                
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                      className="quantity-btn"
                      data-testid={`cart-decrease-${item.product.id}`}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-8 text-center font-bold text-navy">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      className="quantity-btn"
                      data-testid={`cart-increase-${item.product.id}`}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(item.product.id)}
                    className="text-red-500 hover:text-red-700 transition-colors p-2"
                    data-testid={`cart-remove-${item.product.id}`}
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="mt-6 card-henu">
          <h3 className="font-heading text-lg text-navy mb-4">RESUMEN</h3>
          <div className="space-y-2 mb-4">
            {items.map((item) => (
              <div key={item.product.id} className="flex justify-between text-navy/80">
                <span>{item.product.name} x{item.quantity}</span>
                <span>${(item.product.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="border-t-2 border-navy pt-4 flex justify-between">
            <span className="font-heading text-xl text-navy">TOTAL</span>
            <span className="font-heading text-xl text-primary">${total.toFixed(2)}</span>
          </div>
        </div>

        {/* Checkout Button */}
        <button
          onClick={handleCheckout}
          className="w-full mt-6 bg-primary text-white py-4 rounded-full font-bold uppercase btn-henu text-lg"
          data-testid="checkout-btn"
        >
          {isAuthenticated ? 'Continuar al pago' : 'Iniciar sesión para ordenar'}
        </button>
      </div>
    </div>
  );
};

export default CartPage;
