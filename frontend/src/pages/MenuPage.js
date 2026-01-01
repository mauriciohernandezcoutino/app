import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import axios from 'axios';
import ProductCard from '../components/ProductCard';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const MenuPage = () => {
  const { category } = useParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(category || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
    fetchProducts();
  }, []);

  useEffect(() => {
    if (category) {
      setSelectedCategory(category);
    }
  }, [category]);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories([{ id: 'all', name: 'Todos' }, ...response.data]);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/products`);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen" data-testid="menu-page">
      {/* Header */}
      <div className="bg-accent px-6 py-4 border-b-2 border-navy">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center gap-4 mb-4">
            <Link to="/" className="text-navy" data-testid="back-to-home">
              <ArrowLeft size={24} />
            </Link>
            <h1 className="font-heading text-2xl text-navy">MENÚ</h1>
          </div>
          
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-navy/50" size={20} />
            <input
              type="text"
              placeholder="Buscar productos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-henu w-full pl-12"
              data-testid="search-input"
            />
          </div>
        </div>
      </div>

      {/* Categories Tabs */}
      <div className="px-6 py-4 overflow-x-auto">
        <div className="max-w-lg mx-auto">
          <div className="flex gap-2 pb-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full whitespace-nowrap font-bold text-sm border-2 border-navy transition-all duration-200 ${
                  selectedCategory === cat.id
                    ? 'bg-primary text-white shadow-hard'
                    : 'bg-white text-navy hover:bg-accent/30'
                }`}
                data-testid={`category-tab-${cat.id}`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="px-6 py-4 max-w-lg mx-auto">
        {loading ? (
          <div className="grid grid-cols-2 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="card-henu animate-pulse">
                <div className="bg-gray-200 h-40 rounded-lg mb-3" />
                <div className="bg-gray-200 h-4 rounded mb-2" />
                <div className="bg-gray-200 h-3 rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4">
            {filteredProducts.map((product, index) => (
              <div key={product.id} style={{ animationDelay: `${index * 0.05}s` }}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="text-6xl mb-4">🍔</span>
            <h3 className="font-heading text-xl text-navy mb-2">No hay productos</h3>
            <p className="text-navy/70">No encontramos productos con esa búsqueda</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuPage;
