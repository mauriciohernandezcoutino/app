import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, UtensilsCrossed, ShoppingCart, User } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const BottomNav = () => {
  const location = useLocation();
  const { itemCount } = useCart();
  const { isAuthenticated, isAdmin } = useAuth();

  const navItems = [
    { path: '/', icon: Home, label: 'Inicio' },
    { path: '/menu', icon: UtensilsCrossed, label: 'Menú' },
    { path: '/cart', icon: ShoppingCart, label: 'Carrito', badge: itemCount },
    { path: isAuthenticated ? '/profile' : '/auth', icon: User, label: isAuthenticated ? 'Perfil' : 'Entrar' },
  ];

  const isActive = (path) => {
    if (path === '/menu') {
      return location.pathname.startsWith('/menu');
    }
    return location.pathname === path;
  };

  return (
    <nav className="bottom-nav" data-testid="bottom-nav">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          
          return (
            <Link
              key={item.path}
              to={item.path}
              data-testid={`nav-${item.label.toLowerCase()}`}
              className={`flex flex-col items-center justify-center px-4 py-2 transition-all duration-200 relative ${
                active ? 'text-primary' : 'text-navy'
              }`}
            >
              <div className="relative">
                <Icon 
                  size={24} 
                  strokeWidth={active ? 2.5 : 2}
                  className={active ? 'transform scale-110' : ''}
                />
                {item.badge > 0 && (
                  <span className="absolute -top-2 -right-2 bg-primary text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              <span className={`text-xs mt-1 font-medium ${active ? 'font-bold' : ''}`}>
                {item.label}
              </span>
              {active && (
                <div className="absolute bottom-0 w-8 h-1 bg-primary rounded-full" />
              )}
            </Link>
          );
        })}
        {isAdmin && (
          <Link
            to="/admin"
            data-testid="nav-admin"
            className={`flex flex-col items-center justify-center px-4 py-2 transition-all duration-200 ${
              location.pathname === '/admin' ? 'text-primary' : 'text-navy'
            }`}
          >
            <div className="w-6 h-6 bg-accent rounded flex items-center justify-center border-2 border-navy">
              <span className="text-xs font-bold text-navy">A</span>
            </div>
            <span className="text-xs mt-1 font-medium">Admin</span>
          </Link>
        )}
      </div>
    </nav>
  );
};

export default BottomNav;
