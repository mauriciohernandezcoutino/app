import React, { useState } from 'react';
import { Plus, Minus, ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';

const ProductCard = ({ product }) => {
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCart();

  const handleAddToCart = () => {
    addItem(product, quantity);
    toast.success(`${product.name} agregado al carrito`);
    setQuantity(1);
  };

  return (
    <div className="card-henu animate-slide-up" data-testid={`product-card-${product.id}`}>
      <img
        src={product.image_url}
        alt={product.name}
        className="product-image mb-3"
        onError={(e) => {
          e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';
        }}
      />
      <h3 className="font-heading text-lg text-navy mb-1">{product.name}</h3>
      <p className="text-sm text-navy/70 mb-2 line-clamp-2">{product.description}</p>
      <div className="flex items-center justify-between mt-3">
        <span className="font-heading text-xl text-primary">${product.price.toFixed(2)}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            className="quantity-btn"
            data-testid={`decrease-qty-${product.id}`}
          >
            <Minus size={16} />
          </button>
          <span className="w-8 text-center font-bold text-navy">{quantity}</span>
          <button
            onClick={() => setQuantity(quantity + 1)}
            className="quantity-btn"
            data-testid={`increase-qty-${product.id}`}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <button
        onClick={handleAddToCart}
        disabled={!product.available}
        className={`w-full mt-3 py-3 px-4 rounded-full flex items-center justify-center gap-2 btn-henu ${
          product.available
            ? 'bg-primary text-white'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
        data-testid={`add-to-cart-${product.id}`}
      >
        <ShoppingCart size={18} />
        {product.available ? 'Agregar' : 'No disponible'}
      </button>
    </div>
  );
};

export default ProductCard;
