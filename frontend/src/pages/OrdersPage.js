import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Package, Clock, MapPin } from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API}/orders`);
      setOrders(response.data);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { class: 'status-pending', label: 'Pendiente' },
      confirmed: { class: 'status-confirmed', label: 'Confirmado' },
      preparing: { class: 'status-preparing', label: 'Preparando' },
      ready: { class: 'status-ready', label: 'Listo' },
      delivered: { class: 'status-delivered', label: 'Entregado' },
      cancelled: { class: 'status-cancelled', label: 'Cancelado' },
    };
    return statusMap[status] || { class: 'status-pending', label: status };
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen" data-testid="orders-page">
      {/* Header */}
      <div className="bg-secondary px-6 py-4 border-b-2 border-navy">
        <div className="max-w-lg mx-auto flex items-center gap-4">
          <Link to="/profile" className="text-navy" data-testid="back-to-profile">
            <ArrowLeft size={24} />
          </Link>
          <h1 className="font-heading text-2xl text-navy">MIS PEDIDOS</h1>
        </div>
      </div>

      <div className="px-6 py-6 max-w-lg mx-auto">
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="card-henu animate-pulse">
                <div className="bg-gray-200 h-6 rounded w-1/3 mb-4" />
                <div className="bg-gray-200 h-4 rounded w-full mb-2" />
                <div className="bg-gray-200 h-4 rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order, index) => {
              const status = getStatusBadge(order.order_status);
              return (
                <div
                  key={order.id}
                  className="card-henu animate-slide-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                  data-testid={`order-${order.id}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-heading text-navy">
                      Pedido #{order.id.slice(-6).toUpperCase()}
                    </span>
                    <span className={`status-badge ${status.class}`}>
                      {status.label}
                    </span>
                  </div>

                  <div className="space-y-2 mb-4">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-navy/80 text-sm">
                        <span>{item.name} x{item.quantity}</span>
                        <span>${item.subtotal.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-navy/20 pt-3 space-y-2">
                    <div className="flex items-center gap-2 text-sm text-navy/70">
                      <Clock size={16} />
                      <span>{formatDate(order.created_at)}</span>
                    </div>
                    {order.delivery_type === 'delivery' && order.delivery_address && (
                      <div className="flex items-center gap-2 text-sm text-navy/70">
                        <MapPin size={16} />
                        <span>{order.delivery_address}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-sm text-navy/70">
                        {order.delivery_type === 'delivery' ? 'Delivery' : 'Recoger en tienda'}
                        {' • '}
                        {order.payment_method === 'stripe' ? 'Tarjeta' : 'Efectivo'}
                      </span>
                      <span className="font-heading text-lg text-primary">
                        ${order.total.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state py-20">
            <Package size={80} className="text-navy/30 mb-4" />
            <h3 className="font-heading text-xl text-navy mb-2">Sin pedidos</h3>
            <p className="text-navy/70 mb-6">¡Haz tu primer pedido!</p>
            <Link
              to="/menu"
              className="bg-primary text-white px-8 py-3 rounded-full font-bold uppercase btn-henu"
              data-testid="go-to-menu-btn"
            >
              Ver Menú
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
