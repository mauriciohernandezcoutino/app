import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, CreditCard, Banknote, Truck, Store } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CheckoutPage = () => {
  const { items, total, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [deliveryType, setDeliveryType] = useState('pickup');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmitOrder = async () => {
    if (items.length === 0) {
      toast.error('Tu carrito está vacío');
      return;
    }

    if (deliveryType === 'delivery' && !deliveryAddress.trim()) {
      toast.error('Por favor ingresa tu dirección de entrega');
      return;
    }

    setLoading(true);

    try {
      const orderData = {
        items: items.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity,
        })),
        delivery_type: deliveryType,
        delivery_address: deliveryType === 'delivery' ? deliveryAddress : '',
        payment_method: paymentMethod,
        notes,
      };

      const response = await axios.post(`${API}/orders`, orderData);
      const { order, requires_payment } = response.data;

      if (requires_payment && paymentMethod === 'stripe') {
        // Create Stripe checkout session
        const checkoutResponse = await axios.post(`${API}/payments/checkout`, {
          order_id: order.id,
          origin_url: window.location.origin,
        });
        
        // Redirect to Stripe
        window.location.href = checkoutResponse.data.checkout_url;
      } else {
        // Cash payment - order confirmed
        clearCart();
        toast.success('¡Pedido realizado con éxito!');
        navigate('/orders');
      }
    } catch (error) {
      const message = error.response?.data?.detail || 'Error al procesar el pedido';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    navigate('/cart');
    return null;
  }

  return (
    <div className="min-h-screen" data-testid="checkout-page">
      {/* Header */}
      <div className="bg-accent px-6 py-4 border-b-2 border-navy">
        <div className="max-w-lg mx-auto flex items-center gap-4">
          <Link to="/cart" className="text-navy" data-testid="back-to-cart">
            <ArrowLeft size={24} />
          </Link>
          <h1 className="font-heading text-2xl text-navy">CHECKOUT</h1>
        </div>
      </div>

      <div className="px-6 py-6 max-w-lg mx-auto space-y-6">
        {/* Delivery Type */}
        <div className="card-henu">
          <h3 className="font-heading text-lg text-navy mb-4">TIPO DE ENTREGA</h3>
          
          <div
            onClick={() => setDeliveryType('pickup')}
            className={`radio-option ${deliveryType === 'pickup' ? 'selected' : ''}`}
            data-testid="pickup-option"
          >
            <input
              type="radio"
              name="deliveryType"
              checked={deliveryType === 'pickup'}
              onChange={() => setDeliveryType('pickup')}
            />
            <Store className="mr-3 text-navy" size={24} />
            <div>
              <span className="font-bold text-navy">Recoger en tienda</span>
              <p className="text-sm text-navy/70">Recoge tu pedido en HENU</p>
            </div>
          </div>

          <div
            onClick={() => setDeliveryType('delivery')}
            className={`radio-option ${deliveryType === 'delivery' ? 'selected' : ''}`}
            data-testid="delivery-option"
          >
            <input
              type="radio"
              name="deliveryType"
              checked={deliveryType === 'delivery'}
              onChange={() => setDeliveryType('delivery')}
            />
            <Truck className="mr-3 text-navy" size={24} />
            <div>
              <span className="font-bold text-navy">Delivery</span>
              <p className="text-sm text-navy/70">Entrega a domicilio</p>
            </div>
          </div>

          {deliveryType === 'delivery' && (
            <div className="mt-4">
              <label className="form-label">Dirección de entrega</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-navy/50" size={20} />
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Tu dirección completa"
                  className="input-henu w-full pl-12"
                  data-testid="delivery-address-input"
                />
              </div>
            </div>
          )}
        </div>

        {/* Payment Method */}
        <div className="card-henu">
          <h3 className="font-heading text-lg text-navy mb-4">MÉTODO DE PAGO</h3>
          
          <div
            onClick={() => setPaymentMethod('cash')}
            className={`radio-option ${paymentMethod === 'cash' ? 'selected' : ''}`}
            data-testid="cash-option"
          >
            <input
              type="radio"
              name="paymentMethod"
              checked={paymentMethod === 'cash'}
              onChange={() => setPaymentMethod('cash')}
            />
            <Banknote className="mr-3 text-navy" size={24} />
            <div>
              <span className="font-bold text-navy">Efectivo</span>
              <p className="text-sm text-navy/70">Paga al recibir tu pedido</p>
            </div>
          </div>

          <div
            onClick={() => setPaymentMethod('stripe')}
            className={`radio-option ${paymentMethod === 'stripe' ? 'selected' : ''}`}
            data-testid="stripe-option"
          >
            <input
              type="radio"
              name="paymentMethod"
              checked={paymentMethod === 'stripe'}
              onChange={() => setPaymentMethod('stripe')}
            />
            <CreditCard className="mr-3 text-navy" size={24} />
            <div>
              <span className="font-bold text-navy">Tarjeta</span>
              <p className="text-sm text-navy/70">Pago seguro con Stripe</p>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="card-henu">
          <h3 className="font-heading text-lg text-navy mb-4">NOTAS (opcional)</h3>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Instrucciones especiales para tu pedido..."
            className="input-henu w-full h-24 resize-none"
            data-testid="notes-input"
          />
        </div>

        {/* Order Summary */}
        <div className="card-henu">
          <h3 className="font-heading text-lg text-navy mb-4">TU PEDIDO</h3>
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
            <span className="font-heading text-xl text-primary">${total.toFixed(2)} MXN</span>
          </div>
        </div>

        {/* Submit Button */}
        <button
          onClick={handleSubmitOrder}
          disabled={loading}
          className="w-full bg-primary text-white py-4 rounded-full font-bold uppercase btn-henu text-lg"
          data-testid="place-order-btn"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
              Procesando...
            </span>
          ) : paymentMethod === 'stripe' ? (
            'Pagar con tarjeta'
          ) : (
            'Confirmar pedido'
          )}
        </button>
      </div>
    </div>
  );
};

export default CheckoutPage;
