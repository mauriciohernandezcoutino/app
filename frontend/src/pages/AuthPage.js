import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Lock, User, Phone, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    address: '',
  });

  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
        toast.success('¡Bienvenido de vuelta!');
      } else {
        await register(formData);
        toast.success('¡Cuenta creada exitosamente!');
      }
      navigate(redirectTo);
    } catch (error) {
      const message = error.response?.data?.detail || 'Error en la autenticación';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="min-h-screen" data-testid="auth-page">
      {/* Header */}
      <div className="bg-primary px-6 py-4 border-b-2 border-navy">
        <div className="max-w-lg mx-auto flex items-center gap-4">
          <Link to="/" className="text-white" data-testid="back-to-home">
            <ArrowLeft size={24} />
          </Link>
          <h1 className="font-heading text-2xl text-white">
            {isLogin ? 'INICIAR SESIÓN' : 'REGISTRARSE'}
          </h1>
        </div>
      </div>

      <div className="px-6 py-8 max-w-lg mx-auto">
        {/* Toggle */}
        <div className="flex mb-8">
          <button
            onClick={() => setIsLogin(true)}
            className={`tab-button flex-1 ${isLogin ? 'active' : ''}`}
            data-testid="login-tab"
          >
            Entrar
          </button>
          <button
            onClick={() => setIsLogin(false)}
            className={`tab-button flex-1 ${!isLogin ? 'active' : ''}`}
            data-testid="register-tab"
          >
            Registrarse
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div className="form-group">
                <label className="form-label">Nombre completo</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 transform -translate-y-1/2 text-navy/50" size={20} />
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Tu nombre"
                    className="input-henu w-full pl-12"
                    required={!isLogin}
                    data-testid="name-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Teléfono</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 text-navy/50" size={20} />
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Tu teléfono"
                    className="input-henu w-full pl-12"
                    required={!isLogin}
                    data-testid="phone-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Dirección (opcional)</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-navy/50" size={20} />
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Tu dirección para delivery"
                    className="input-henu w-full pl-12"
                    data-testid="address-input"
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">Email</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 text-navy/50" size={20} />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="tu@email.com"
                className="input-henu w-full pl-12"
                required
                data-testid="email-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 text-navy/50" size={20} />
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="input-henu w-full pl-12"
                required
                minLength={6}
                data-testid="password-input"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-4 rounded-full font-bold uppercase btn-henu text-lg mt-6"
            data-testid="auth-submit-btn"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                Procesando...
              </span>
            ) : isLogin ? (
              'Iniciar Sesión'
            ) : (
              'Crear Cuenta'
            )}
          </button>
        </form>

        {/* Demo credentials */}
        {isLogin && (
          <div className="mt-8 p-4 bg-accent/20 rounded-xl border-2 border-navy">
            <p className="font-bold text-navy text-sm mb-2">Credenciales de prueba (Admin):</p>
            <p className="text-navy/70 text-sm">Email: admin@henu.com</p>
            <p className="text-navy/70 text-sm">Password: admin123</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthPage;
