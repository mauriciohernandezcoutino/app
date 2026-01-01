import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Edit, Trash2, Package, Check } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    image_url: '',
    available: true,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productsRes, ordersRes, categoriesRes] = await Promise.all([
        axios.get(`${API}/products`),
        axios.get(`${API}/admin/orders`),
        axios.get(`${API}/categories`),
      ]);
      setProducts(productsRes.data);
      setOrders(ordersRes.data);
      setCategories(categoriesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenProductModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setProductForm({
        name: product.name,
        description: product.description,
        price: product.price.toString(),
        category: product.category,
        image_url: product.image_url,
        available: product.available,
      });
    } else {
      setEditingProduct(null);
      setProductForm({
        name: '',
        description: '',
        price: '',
        category: '',
        image_url: '',
        available: true,
      });
    }
    setShowProductModal(true);
  };

  const handleSaveProduct = async () => {
    try {
      const data = {
        ...productForm,
        price: parseFloat(productForm.price),
      };

      if (editingProduct) {
        await axios.put(`${API}/admin/products/${editingProduct.id}`, data);
        toast.success('Producto actualizado');
      } else {
        await axios.post(`${API}/admin/products`, data);
        toast.success('Producto creado');
      }
      
      setShowProductModal(false);
      fetchData();
    } catch (error) {
      const message = error.response?.data?.detail || 'Error al guardar producto';
      toast.error(message);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('¿Eliminar este producto?')) return;
    
    try {
      await axios.delete(`${API}/admin/products/${productId}`);
      toast.success('Producto eliminado');
      fetchData();
    } catch (error) {
      toast.error('Error al eliminar producto');
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await axios.put(`${API}/admin/orders/${orderId}/status?status=${newStatus}`);
      toast.success('Estado actualizado');
      fetchData();
    } catch (error) {
      toast.error('Error al actualizar estado');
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
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen" data-testid="admin-page">
      {/* Header */}
      <div className="bg-navy px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <Link to="/profile" className="text-white" data-testid="back-to-profile">
            <ArrowLeft size={24} />
          </Link>
          <h1 className="font-heading text-2xl text-white">ADMINISTRACIÓN</h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-6 py-4 bg-white border-b-2 border-navy">
        <div className="max-w-4xl mx-auto flex">
          <button
            onClick={() => setActiveTab('products')}
            className={`tab-button flex-1 ${activeTab === 'products' ? 'active' : ''}`}
            data-testid="products-tab"
          >
            Productos
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`tab-button flex-1 ${activeTab === 'orders' ? 'active' : ''}`}
            data-testid="orders-tab"
          >
            Pedidos
          </button>
        </div>
      </div>

      <div className="px-6 py-6 max-w-4xl mx-auto">
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mx-auto"></div>
          </div>
        ) : activeTab === 'products' ? (
          <>
            {/* Add Product Button */}
            <button
              onClick={() => handleOpenProductModal()}
              className="mb-6 bg-primary text-white px-6 py-3 rounded-full font-bold uppercase btn-henu flex items-center gap-2"
              data-testid="add-product-btn"
            >
              <Plus size={20} />
              Agregar Producto
            </button>

            {/* Products Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((product) => (
                <div key={product.id} className="card-henu" data-testid={`admin-product-${product.id}`}>
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-32 object-cover rounded-lg border-2 border-navy mb-3"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';
                    }}
                  />
                  <h3 className="font-bold text-navy">{product.name}</h3>
                  <p className="text-sm text-navy/70 truncate">{product.description}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="font-heading text-primary">${product.price.toFixed(2)}</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${product.available ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {product.available ? 'Disponible' : 'No disponible'}
                    </span>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleOpenProductModal(product)}
                      className="flex-1 bg-secondary text-white py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-1"
                      data-testid={`edit-product-${product.id}`}
                    >
                      <Edit size={16} />
                      Editar
                    </button>
                    <button
                      onClick={() => handleDeleteProduct(product.id)}
                      className="bg-red-500 text-white py-2 px-4 rounded-lg"
                      data-testid={`delete-product-${product.id}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            {/* Orders List */}
            <div className="space-y-4">
              {orders.length > 0 ? (
                orders.map((order) => {
                  const status = getStatusBadge(order.order_status);
                  return (
                    <div key={order.id} className="card-henu" data-testid={`admin-order-${order.id}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <span className="font-heading text-navy">
                            #{order.id.slice(-6).toUpperCase()}
                          </span>
                          <span className="text-sm text-navy/70 ml-2">
                            {formatDate(order.created_at)}
                          </span>
                        </div>
                        <span className={`status-badge ${status.class}`}>
                          {status.label}
                        </span>
                      </div>

                      <div className="space-y-1 mb-3">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="text-sm text-navy/80">
                            {item.name} x{item.quantity} - ${item.subtotal.toFixed(2)}
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between border-t border-navy/20 pt-3">
                        <div className="text-sm text-navy/70">
                          {order.delivery_type === 'delivery' ? '🚗 Delivery' : '🏪 Recoger'}
                          {' • '}
                          {order.payment_method === 'stripe' ? '💳 Tarjeta' : '💵 Efectivo'}
                          {order.payment_status === 'paid' && ' ✓ Pagado'}
                        </div>
                        <span className="font-heading text-primary">
                          ${order.total.toFixed(2)}
                        </span>
                      </div>

                      {order.delivery_address && (
                        <p className="text-sm text-navy/70 mt-2">
                          📍 {order.delivery_address}
                        </p>
                      )}

                      {/* Status Update */}
                      <div className="mt-4">
                        <label className="form-label">Actualizar estado:</label>
                        <Select
                          value={order.order_status}
                          onValueChange={(value) => handleUpdateOrderStatus(order.id, value)}
                        >
                          <SelectTrigger className="w-full" data-testid={`status-select-${order.id}`}>
                            <SelectValue placeholder="Seleccionar estado" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pendiente</SelectItem>
                            <SelectItem value="confirmed">Confirmado</SelectItem>
                            <SelectItem value="preparing">Preparando</SelectItem>
                            <SelectItem value="ready">Listo</SelectItem>
                            <SelectItem value="delivered">Entregado</SelectItem>
                            <SelectItem value="cancelled">Cancelado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="empty-state py-12">
                  <Package size={60} className="text-navy/30 mb-4" />
                  <h3 className="font-heading text-xl text-navy">Sin pedidos</h3>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Product Modal */}
      <Dialog open={showProductModal} onOpenChange={setShowProductModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-navy">
              {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 mt-4">
            <div>
              <label className="form-label">Nombre</label>
              <input
                type="text"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                className="input-henu w-full"
                data-testid="product-name-input"
              />
            </div>

            <div>
              <label className="form-label">Descripción</label>
              <textarea
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                className="input-henu w-full h-20 resize-none"
                data-testid="product-description-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">Precio (MXN)</label>
                <input
                  type="number"
                  step="0.01"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  className="input-henu w-full"
                  data-testid="product-price-input"
                />
              </div>
              <div>
                <label className="form-label">Categoría</label>
                <Select
                  value={productForm.category}
                  onValueChange={(value) => setProductForm({ ...productForm, category: value })}
                >
                  <SelectTrigger data-testid="product-category-select">
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="form-label">URL de imagen</label>
              <input
                type="url"
                value={productForm.image_url}
                onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                className="input-henu w-full"
                placeholder="https://..."
                data-testid="product-image-input"
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={productForm.available}
                onChange={(e) => setProductForm({ ...productForm, available: e.target.checked })}
                className="w-5 h-5 accent-primary"
                data-testid="product-available-checkbox"
              />
              <label className="font-medium text-navy">Disponible</label>
            </div>

            <button
              onClick={handleSaveProduct}
              className="w-full bg-primary text-white py-3 rounded-full font-bold uppercase btn-henu flex items-center justify-center gap-2"
              data-testid="save-product-btn"
            >
              <Check size={20} />
              {editingProduct ? 'Actualizar' : 'Crear'} Producto
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPage;
