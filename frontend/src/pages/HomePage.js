import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MapPin, Clock } from 'lucide-react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const LOGO_URL = "https://customer-assets.emergentagent.com/job_11fa1109-c533-4b8b-a472-61d8d19a7cd2/artifacts/jd36mgfn_580860824_1133071079038346_5007000219197515664_n.jpg";

const HomePage = () => {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);

  useEffect(() => {
    fetchCategories();
    fetchFeaturedProducts();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchFeaturedProducts = async () => {
    try {
      const response = await axios.get(`${API}/products`);
      setFeaturedProducts(response.data.slice(0, 4));
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  return (
    <div className="min-h-screen" data-testid="home-page">
      {/* Hero Section */}
      <div className="hero-section px-6 py-8">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <div className="logo-container">
              <img src={LOGO_URL} alt="HENU Logo" />
            </div>
            <div>
              <h1 className="font-heading text-4xl text-navy">HENU</h1>
              <p className="text-navy/80 font-medium">Cafetería & Más</p>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-4 border-2 border-navy shadow-hard">
            <div className="flex items-center gap-3 mb-2">
              <MapPin className="text-primary" size={20} />
              <span className="font-medium text-navy">Tu cafetería favorita</span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="text-secondary" size={20} />
              <span className="text-navy/70">Lun - Dom: 8:00 AM - 10:00 PM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Categories Section */}
      <div className="px-6 py-8 max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-2xl text-navy">CATEGORÍAS</h2>
          <Link 
            to="/menu" 
            className="flex items-center text-primary font-bold text-sm"
            data-testid="view-all-categories"
          >
            Ver todo <ChevronRight size={18} />
          </Link>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          {categories.map((category, index) => (
            <Link
              key={category.id}
              to={`/menu/${category.id}`}
              className="category-card p-4 animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
              data-testid={`category-${category.id}`}
            >
              <img
                src={category.image}
                alt={category.name}
                className="category-image mb-2"
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';
                }}
              />
              <span className="font-heading text-navy text-sm">{category.name}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Featured Products */}
      <div className="px-6 py-4 max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-2xl text-navy">DESTACADOS</h2>
          <Link 
            to="/menu" 
            className="flex items-center text-primary font-bold text-sm"
            data-testid="view-all-products"
          >
            Ver menú <ChevronRight size={18} />
          </Link>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          {featuredProducts.map((product, index) => (
            <div
              key={product.id}
              className="card-henu animate-slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
              data-testid={`featured-${product.id}`}
            >
              <img
                src={product.image_url}
                alt={product.name}
                className="w-full h-24 object-cover rounded-lg border-2 border-navy mb-2"
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';
                }}
              />
              <h3 className="font-bold text-navy text-sm truncate">{product.name}</h3>
              <span className="font-heading text-primary">${product.price.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Banner */}
      <div className="px-6 py-8 max-w-lg mx-auto">
        <div className="bg-primary rounded-xl p-6 border-2 border-navy shadow-hard text-white text-center">
          <h3 className="font-heading text-2xl mb-2">¡ORDENA AHORA!</h3>
          <p className="mb-4 opacity-90">Recogida o delivery a domicilio</p>
          <Link
            to="/menu"
            className="inline-block bg-white text-primary px-8 py-3 rounded-full font-bold uppercase btn-henu"
            data-testid="order-now-btn"
          >
            Ver Menú
          </Link>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
