import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle, XCircle, Loader } from 'lucide-react';
import axios from 'axios';
import { useCart } from '../context/CartContext';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PaymentSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [status, setStatus] = useState('loading'); // loading, success, error
  const [paymentData, setPaymentData] = useState(null);
  const { clearCart } = useCart();

  useEffect(() => {
    if (sessionId) {
      pollPaymentStatus(sessionId, 0);
    } else {
      setStatus('error');
    }
  }, [sessionId]);

  const pollPaymentStatus = async (sid, attempts) => {
    const maxAttempts = 5;
    const pollInterval = 2000;

    if (attempts >= maxAttempts) {
      setStatus('error');
      return;
    }

    try {
      const response = await axios.get(`${API}/payments/status/${sid}`);
      const data = response.data;
      setPaymentData(data);

      if (data.payment_status === 'paid') {
        setStatus('success');
        clearCart();
        return;
      } else if (data.status === 'expired') {
        setStatus('error');
        return;
      }

      // Continue polling
      setTimeout(() => pollPaymentStatus(sid, attempts + 1), pollInterval);
    } catch (error) {
      console.error('Error checking payment status:', error);
      setTimeout(() => pollPaymentStatus(sid, attempts + 1), pollInterval);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6" data-testid="payment-success-page">
      <div className="card-henu text-center max-w-md w-full py-12">
        {status === 'loading' && (
          <>
            <Loader size={80} className="text-primary mx-auto mb-6 animate-spin" />
            <h1 className="font-heading text-2xl text-navy mb-2">Verificando pago...</h1>
            <p className="text-navy/70">Por favor espera mientras confirmamos tu pago</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle size={80} className="text-green-500 mx-auto mb-6" />
            <h1 className="font-heading text-2xl text-navy mb-2">¡Pago exitoso!</h1>
            <p className="text-navy/70 mb-6">Tu pedido ha sido confirmado</p>
            {paymentData && (
              <p className="text-lg font-bold text-primary mb-6">
                Total: ${(paymentData.amount_total / 100).toFixed(2)} MXN
              </p>
            )}
            <div className="space-y-3">
              <Link
                to="/orders"
                className="block bg-primary text-white py-3 rounded-full font-bold uppercase btn-henu"
                data-testid="view-orders-btn"
              >
                Ver mis pedidos
              </Link>
              <Link
                to="/menu"
                className="block bg-white text-navy py-3 rounded-full font-bold uppercase border-2 border-navy"
                data-testid="continue-shopping-btn"
              >
                Seguir comprando
              </Link>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle size={80} className="text-red-500 mx-auto mb-6" />
            <h1 className="font-heading text-2xl text-navy mb-2">Error en el pago</h1>
            <p className="text-navy/70 mb-6">No pudimos verificar tu pago. Por favor intenta de nuevo.</p>
            <div className="space-y-3">
              <Link
                to="/cart"
                className="block bg-primary text-white py-3 rounded-full font-bold uppercase btn-henu"
                data-testid="retry-btn"
              >
                Volver al carrito
              </Link>
              <Link
                to="/"
                className="block bg-white text-navy py-3 rounded-full font-bold uppercase border-2 border-navy"
                data-testid="go-home-btn"
              >
                Ir al inicio
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccessPage;
