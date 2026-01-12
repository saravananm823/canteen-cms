import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrder } from '../../context/OrderContext.jsx';

import api, { API_BASE_URL } from '../../config/api.js';
import Layout from '../../components/Layout.jsx';
import Loading from '../../components/Loading.jsx';
import noImage from '../../assets/No_image.png';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { 
  FaPlus, 
  FaMinus, 
  FaTh, 
  FaList, 
  FaSignOutAlt, 
  FaShoppingCart,
  FaClock,
  FaFilter,
  FaShoppingBag,
  FaTag,
  FaChevronRight
} from 'react-icons/fa';
import { RiShoppingCartFill } from 'react-icons/ri';

const ProductSelection = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('productViewMode') || 'card';
  });
  const [timeSlot, setTimeSlot] = useState('');
  const { selectedUnit, selectedProducts, adjustProductQuantity } = useOrder();

  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { logout } = useAuth();

  useEffect(() => {
    localStorage.setItem('productViewMode', viewMode);
  }, [viewMode]);

  const fetchProducts = useCallback(async (isAutoRefresh = false) => {
    if (!selectedUnit) {
      setError('You are not assigned to a unit. Please contact administrator.');
      setLoading(!isAutoRefresh);
      return;
    }

    try {
      if (!isAutoRefresh) setLoading(true);
      setError('');

      // Warm up printer connection
      api.get('/printer/ping').catch((err) => {
        console.warn('[Printer Ping] Kiosk warm-up failed:', err?.message || err);
      });

      // Fetch products
      const response = await api.get(`/products?unit_id=${selectedUnit.id}&is_active=true&filter_by_time=true`);
      const validProducts = response.data.products || [];
      const currentSlot = response.data.currentSlot;

      setProducts(validProducts);
      setTimeSlot(currentSlot || '');

      if (validProducts.length === 0) {
        if (currentSlot) {
          setError(`No products available for ${currentSlot} slot.`);
        } else {
          setError('No active time slot at this time. Please check operation hours.');
        }
      }
    } catch (error) {
      console.error('Fetch products error:', error);
      if (!isAutoRefresh) setError('Failed to load products. Please try again.');
    } finally {
      if (!isAutoRefresh) setLoading(false);
    }
  }, [selectedUnit]);

  useEffect(() => {
    fetchProducts();

    const interval = setInterval(() => {
      fetchProducts(true);
    }, 60000);

    return () => clearInterval(interval);
  }, [fetchProducts]);

  const productQuantities = useMemo(() => {
    const map = {};
    selectedProducts.forEach((p) => {
      map[p.id] = p.quantity || 1;
    });
    return map;
  }, [selectedProducts]);

  const totalSelectedCount = useMemo(
    () => selectedProducts.reduce((sum, p) => sum + (p.quantity || 1), 0),
    [selectedProducts]
  );

  const totalPrice = useMemo(() => {
    return selectedProducts.reduce((sum, p) => {
      return sum + (parseFloat(p.price) * (p.quantity || 1));
    }, 0);
  }, [selectedProducts]);

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to logout?')) {
      await logout();
    }
  };

  const handleContinue = () => {
    if (totalSelectedCount === 0) {
      alert('Please select at least one product');
      return;
    }
    navigate('/kiosk/calendar');
  };

  if (loading) {
    return (
      <Layout>
        <Loading />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className={`min-h-screen ${isDark ? 'bg-gradient-to-br from-gray-900 to-black text-gray-100' : 'bg-gradient-to-br from-gray-50 to-blue-50 text-gray-900'}`}>
        {/* Header */}
        <div className={`sticky top-0 z-50 backdrop-blur-lg ${isDark ? 'bg-gray-900/80 border-b border-gray-800' : 'bg-white/80 border-b border-gray-200'}`}>
          <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-3">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex-1">
                <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 bg-clip-text text-transparent">
                  Select Products
                </h1>
                {selectedUnit && (
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      {selectedUnit.name}
                    </span>
                    {timeSlot && (
                      <>
                        <span className="text-gray-500">•</span>
                        <div className="flex items-center gap-1 text-sm text-blue-500">
                          <FaClock className="text-xs" />
                          <span>{timeSlot}</span>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                {/* View Toggle */}
                <div className={`flex rounded-xl overflow-hidden shadow-lg ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                  <button
                    onClick={() => setViewMode('card')}
                    className={`p-3 transition-all duration-300 ${viewMode === 'card'
                      ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-lg'
                      : isDark
                        ? 'text-gray-400 hover:text-white hover:bg-gray-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                  >
                    <FaTh className="text-lg" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-3 transition-all duration-300 ${viewMode === 'list'
                      ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-lg'
                      : isDark
                        ? 'text-gray-400 hover:text-white hover:bg-gray-700'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                  >
                    <FaList className="text-lg" />
                  </button>
                </div>

                {/* Cart Summary */}
                <div className={`hidden sm:flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
                  <div className="relative">
                    <RiShoppingCartFill className="text-2xl text-orange-500" />
                    {totalSelectedCount > 0 && (
                      <span className="absolute -top-2 -right-2 bg-gradient-to-r from-orange-500 to-pink-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                        {totalSelectedCount}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold">₹{totalPrice.toFixed(2)}</div>
                    <div className="text-xs text-gray-500">{totalSelectedCount} items</div>
                  </div>
                </div>

                {/* Continue Button */}
                <button
                  onClick={handleContinue}
                  disabled={totalSelectedCount === 0}
                  className={`flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold transition-all duration-300 shadow-lg flex items-center justify-center gap-2 ${totalSelectedCount === 0
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:shadow-xl hover:shadow-orange-500/30 transform hover:-translate-y-0.5'
                    }`}
                >
                  <span>Continue</span>
                  <FaChevronRight />
                </button>

                {/* Logout Button */}
                <button
                  onClick={handleLogout}
                  className={`p-3 rounded-xl shadow-lg transition-all duration-300 ${isDark
                    ? 'bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white'
                    : 'bg-red-50 text-red-500 hover:bg-red-500 hover:text-white'
                    }`}
                >
                  <FaSignOutAlt className="text-lg" />
                </button>
              </div>
            </div>

            {/* Mobile Cart Bar */}
            <div className={`sm:hidden mt-3 p-3 rounded-xl shadow-lg ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <RiShoppingCartFill className="text-xl text-orange-500" />
                  <div>
                    <div className="font-bold">₹{totalPrice.toFixed(2)}</div>
                    <div className="text-sm text-gray-500">{totalSelectedCount} items selected</div>
                  </div>
                </div>
                <button
                  onClick={handleContinue}
                  disabled={totalSelectedCount === 0}
                  className={`px-4 py-2 rounded-lg font-bold transition-all ${totalSelectedCount === 0
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-orange-500 to-pink-500 text-white'
                    }`}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6">
          {error ? (
            <div className="text-center py-16">
              <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${isDark ? 'bg-red-500/10' : 'bg-red-50'}`}>
                <FaShoppingBag className="text-2xl text-red-500" />
              </div>
              <p className="text-red-500 text-lg sm:text-xl">{error}</p>
              <button
                onClick={() => fetchProducts()}
                className="mt-4 px-6 py-2 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg hover:shadow-lg transition-all"
              >
                Retry
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16">
              <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}>
                <FaFilter className="text-2xl text-gray-500" />
              </div>
              <p className={`text-lg ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                No products available
              </p>
            </div>
          ) : viewMode === 'card' ? (
            // CARD VIEW - Modern Grid
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
              {products.map((product) => {
                const quantity = productQuantities[product.id] || 0;
                const isSelected = quantity > 0;
                
                return (
                  <div
                    key={product.id}
                    className={`group relative overflow-hidden rounded-2xl transition-all duration-500 hover:-translate-y-2 ${isSelected
                      ? 'ring-3 ring-orange-400/50 shadow-2xl'
                      : isDark
                        ? 'bg-gray-800/50 hover:bg-gray-800 shadow-lg'
                        : 'bg-white hover:shadow-xl'
                      }`}
                  >
                    {/* Badge */}
                    {isSelected && (
                      <div className="absolute top-3 left-3 z-10">
                        <div className="bg-gradient-to-r from-orange-500 to-pink-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                          {quantity} selected
                        </div>
                      </div>
                    )}

                    {/* Image Container */}
                    <div className="relative aspect-square overflow-hidden">
                      <div className={`absolute inset-0 ${isDark ? 'bg-gray-900' : 'bg-gray-100'}`}></div>
                      <img
                        src={product.image_path ? `${API_BASE_URL}${product.image_path}` : noImage}
                        alt={product.name_en}
                        className="relative z-10 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        onError={(e) => {
                          e.target.src = noImage;
                        }}
                      />
                      {/* Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    </div>

                    {/* Product Info */}
                    <div className="p-4">
                      <h3 className={`font-bold text-sm sm:text-base line-clamp-2 mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {product.name_en}
                      </h3>
                      <p className={`text-xs mb-3 line-clamp-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        {product.name_ta}
                      </p>
                      
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <FaTag className={`text-sm ${isDark ? 'text-orange-400' : 'text-orange-500'}`} />
                          <span className="text-lg font-bold bg-gradient-to-r from-orange-500 to-pink-500 bg-clip-text text-transparent">
                            ₹{parseFloat(product.price).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => adjustProductQuantity(product, -1)}
                          className={`flex-1 py-2 px-3 rounded-lg transition-all ${isSelected
                            ? 'bg-gradient-to-r from-gray-800 to-gray-900 text-white hover:shadow-lg'
                            : isDark
                              ? 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                          <FaMinus className="inline mr-1" />
                          Remove
                        </button>
                        
                        <div className={`flex items-center justify-center min-w-[40px] font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {quantity}
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => adjustProductQuantity(product, 1)}
                          className="flex-1 py-2 px-3 rounded-lg bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:shadow-lg hover:shadow-orange-500/30 transition-all"
                        >
                          <FaPlus className="inline mr-1" />
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            // LIST VIEW - Modern List
            <div className="space-y-3">
              {products.map((product) => {
                const quantity = productQuantities[product.id] || 0;
                const isSelected = quantity > 0;
                
                return (
                  <div
                    key={product.id}
                    className={`group rounded-xl transition-all duration-300 ${isSelected
                      ? 'ring-2 ring-orange-400/50 shadow-lg'
                      : isDark
                        ? 'bg-gray-800/50 hover:bg-gray-800'
                        : 'bg-white hover:shadow-lg'
                      }`}
                  >
                    <div className="flex items-stretch gap-4 p-4">
                      {/* Product Image */}
                      <div className="relative flex-shrink-0 w-24 h-24 rounded-xl overflow-hidden">
                        <div className={`absolute inset-0 ${isDark ? 'bg-gray-900' : 'bg-gray-100'}`}></div>
                        <img
                          src={product.image_path ? `${API_BASE_URL}${product.image_path}` : noImage}
                          alt={product.name_en}
                          className="relative z-10 w-full h-full object-cover"
                          onError={(e) => {
                            e.target.src = noImage;
                          }}
                        />
                        {isSelected && (
                          <div className="absolute top-2 left-2 bg-gradient-to-r from-orange-500 to-pink-500 text-white text-xs font-bold px-2 py-1 rounded shadow-lg">
                            {quantity}
                          </div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 min-w-0 py-1">
                        <h3 className={`font-bold text-base sm:text-lg mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {product.name_en}
                        </h3>
                        <p className={`text-sm mb-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {product.name_ta}
                        </p>
                        
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1">
                            <FaTag className={`text-sm ${isDark ? 'text-orange-400' : 'text-orange-500'}`} />
                            <span className="text-xl font-bold bg-gradient-to-r from-orange-500 to-pink-500 bg-clip-text text-transparent">
                              ₹{parseFloat(product.price).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex flex-col items-center justify-center gap-3 min-w-[120px] border-l pl-4 ml-4 border-gray-200 dark:border-gray-700">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => adjustProductQuantity(product, -1)}
                            className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all ${isSelected
                              ? 'bg-gradient-to-r from-gray-800 to-gray-900 text-white'
                              : isDark
                                ? 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                              }`}
                          >
                            <FaMinus />
                          </button>
                          
                          <div className={`min-w-[40px] text-center text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {quantity}
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => adjustProductQuantity(product, 1)}
                            className="w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:shadow-lg transition-all"
                          >
                            <FaPlus />
                          </button>
                        </div>
                        
                        <div className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {isSelected ? 'In cart' : 'Not selected'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Floating Action Button for Mobile */}
          <div className="fixed bottom-6 right-6 sm:hidden">
            <button
              onClick={handleContinue}
              disabled={totalSelectedCount === 0}
              className={`w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all ${totalSelectedCount === 0
                ? 'bg-gray-400 text-gray-600'
                : 'bg-gradient-to-r from-orange-500 to-pink-500 text-white animate-bounce shadow-lg'
                }`}
            >
              <RiShoppingCartFill className="text-xl" />
            </button>
          </div>
        </div>

        {/* Footer Stats */}
        <div className={`mt-8 py-4 ${isDark ? 'bg-gray-900/50' : 'bg-white/50'}`}>
          <div className="max-w-7xl mx-auto px-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div>
                <div className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {products.length}
                </div>
                <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Total Products
                </div>
              </div>
              <div>
                <div className={`text-2xl font-bold text-orange-500`}>
                  {totalSelectedCount}
                </div>
                <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Selected Items
                </div>
              </div>
              <div>
                <div className={`text-2xl font-bold text-green-500`}>
                  ₹{totalPrice.toFixed(2)}
                </div>
                <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Total Amount
                </div>
              </div>
              <div>
                <div className={`text-2xl font-bold ${isDark ? 'text-blue-400' : 'text-blue-500'}`}>
                  {selectedUnit ? selectedUnit.products_available || 0 : 0}
                </div>
                <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  Available Now
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default ProductSelection;