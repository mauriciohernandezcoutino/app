import React from 'react';
import { Link } from 'react-router-dom';
import { User, Package, LogOut, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_11fa1109-c533-4b8b-a472-61d8d19a7cd2/artifacts/jd36mgfn_580860824_1133071079038346_5007000219197515664_n.jpg";

const ProfilePage = () => {
  const { user, logout, isAdmin } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="min-h-screen" data-testid="profile-page">
      {/* Header */}
      <div className="bg-primary px-6 py-8 border-b-2 border-navy">
        <div className="max-w-lg mx-auto text-center">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-white border-4 border-navy shadow-hard flex items-center justify-center overflow-hidden">
            <img src={LOGO_URL} alt="HENU" className="w-full h-full object-cover" />
          </div>
          <h1 className="font-heading text-2xl text-white mb-1">{user?.name}</h1>
          <p className="text-white/80">{user?.email}</p>
          {isAdmin && (
            <span className="inline-block mt-2 px-4 py-1 bg-accent text-navy font-bold text-sm rounded-full border-2 border-navy">
              Administrador
            </span>
          )}
        </div>
      </div>

      <div className="px-6 py-6 max-w-lg mx-auto space-y-4">
        {/* User Info */}
        <div className="card-henu">
          <h3 className="font-heading text-lg text-navy mb-4">INFORMACIÓN</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-navy">
              <User size={20} className="text-primary" />
              <div>
                <p className="text-sm text-navy/70">Nombre</p>
                <p className="font-medium">{user?.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-navy">
              <Settings size={20} className="text-primary" />
              <div>
                <p className="text-sm text-navy/70">Teléfono</p>
                <p className="font-medium">{user?.phone || 'No especificado'}</p>
              </div>
            </div>
            {user?.address && (
              <div className="flex items-center gap-3 text-navy">
                <Settings size={20} className="text-primary" />
                <div>
                  <p className="text-sm text-navy/70">Dirección</p>
                  <p className="font-medium">{user?.address}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Menu Options */}
        <Link
          to="/orders"
          className="card-henu flex items-center justify-between"
          data-testid="my-orders-link"
        >
          <div className="flex items-center gap-3">
            <Package size={24} className="text-secondary" />
            <span className="font-bold text-navy">Mis Pedidos</span>
          </div>
          <span className="text-navy/50">→</span>
        </Link>

        {isAdmin && (
          <Link
            to="/admin"
            className="card-henu flex items-center justify-between bg-accent/20"
            data-testid="admin-panel-link"
          >
            <div className="flex items-center gap-3">
              <Settings size={24} className="text-navy" />
              <span className="font-bold text-navy">Panel de Administración</span>
            </div>
            <span className="text-navy/50">→</span>
          </Link>
        )}

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full card-henu flex items-center justify-center gap-3 bg-red-50 hover:bg-red-100 transition-colors"
          data-testid="logout-btn"
        >
          <LogOut size={24} className="text-red-500" />
          <span className="font-bold text-red-500">Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );
};

export default ProfilePage;
