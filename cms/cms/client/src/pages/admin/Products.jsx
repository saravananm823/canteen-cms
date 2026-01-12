import { useState, useEffect, useCallback, useRef } from 'react';
import api, { API_BASE_URL } from '../../config/api.js';
import Layout from '../../components/Layout.jsx';
import AdminNavbar from '../../components/AdminNavbar.jsx';
import Loading from '../../components/Loading.jsx';
import { FaEdit, FaTrash, FaPlus, FaToggleOn, FaToggleOff, FaSun, FaCloudSun, FaChevronDown, FaClock, FaMoon, FaBars, FaTimes } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import noImage from '../../assets/No_image.png';
import '../admin/user.css';

const OrderBadge = ({ status }) => {
  const { isDark } = useTheme();
  let colorClass = isDark ? 'bg-slate-700 text-slate-300' : 'bg-gray-100 text-gray-700';

  const s = status ? status.toUpperCase() : '';

  if (s === 'COMPLETED' || s === 'PAID') {
    colorClass = isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-green-100 text-green-700';
  } else if (s === 'PENDING') {
    colorClass = isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-700';
  } else if (s === 'CANCELLED' || s === 'FAILED') {
    colorClass = isDark ? 'bg-rose-500/20 text-rose-300' : 'bg-red-100 text-red-700';
  }

  return (
    <span className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${colorClass}`}>
      {status || 'Unknown'}
    </span>
  );
};

const Products = () => {
  const { user: currentUser } = useAuth();
  const { isDark } = useTheme();
  const [products, setProducts] = useState([]);
  const [units, setUnits] = useState([]);
  const [timeCategories, setTimeCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingTimeCategory, setEditingTimeCategory] = useState(null);
  const [formData, setFormData] = useState({
    name_en: '',
    name_ta: '',
    price: '',
    unit_id: '',
    unit_ids: [],
    is_active: true,
    image: null,
    time_slot: []
  });
  const [timeFormData, setTimeFormData] = useState({
    name: '',
    opening_time: '',
    closing_time: '',
    is_active: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [timeDropdownOpen, setTimeDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const timeDropdownRef = useRef(null);
  const [currentSlot, setCurrentSlot] = useState('');
  const [isMobile, setIsMobile] = useState(false);

  const getTimeSlotIcon = (slotName) => {
    const icons = {
      Morning: <FaSun className={`${isDark ? 'text-primary' : 'text-orange-500'}`} />,
      Afternoon: <FaCloudSun className={`${isDark ? 'text-primary' : 'text-amber-600'}`} />,
      Evening: <FaCloudSun className={`${isDark ? 'text-primary' : 'text-orange-400'}`} />,
      Night: <FaMoon className={`${isDark ? 'text-primary' : 'text-indigo-500'}`} />
    };
    return icons[slotName] || <FaClock className={`${isDark ? 'text-primary' : 'text-slate-500'}`} />;
  };

  const getCurrentSlot = useCallback(() => {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const currentTimeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

    const convertTo24h = (timeStr) => {
      if (!timeStr) return '00:00';
      const match = timeStr.match(/(\d{1,2})[:.](\d{2})\s*(AM|PM)/i);
      if (!match) return '00:00';
      let [, h, m, period] = match;
      h = parseInt(h);
      if (period.toUpperCase() === 'PM' && h !== 12) h += 12;
      if (period.toUpperCase() === 'AM' && h === 12) h = 0;
      return `${h.toString().padStart(2, '0')}:${m}`;
    };

    for (const cat of timeCategories) {
      if (!cat.is_active) continue;
      const open = convertTo24h(cat.opening_time);
      const close = convertTo24h(cat.closing_time);

      if (open > close) {
        if (currentTimeStr >= open || currentTimeStr < close) {
          return cat.name.trim();
        }
      } else {
        if (currentTimeStr >= open && currentTimeStr < close) {
          return cat.name.trim();
        }
      }
    }

    return 'Closed';
  }, [timeCategories]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (timeDropdownRef.current && !timeDropdownRef.current.contains(event.target)) {
        setTimeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchProducts = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const response = await api.get('/products?filter_by_time=true');
      if (response.data.products) {
        setProducts(response.data.products);
        setCurrentSlot(response.data.currentSlot || 'Closed');
      } else {
        setProducts(response.data);
      }
    } catch (error) {
      console.error('Fetch products error:', error);
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, []);

  const fetchUnits = useCallback(async () => {
    try {
      const response = await api.get('/units');
      setUnits(response.data);
    } catch (error) {
      console.error('Fetch units error:', error);
    }
  }, []);

  const fetchTimeCategories = useCallback(async () => {
    try {
      const response = await api.get('/time-categories');
      setTimeCategories(response.data);
    } catch (error) {
      console.error('Fetch time categories error:', error);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchUnits();
    fetchTimeCategories();

    const interval = setInterval(() => {
      fetchProducts(true);
    }, 60000);

    return () => clearInterval(interval);
  }, [fetchProducts, fetchUnits, fetchTimeCategories]);

  useEffect(() => {
    const slot = getCurrentSlot();
    setCurrentSlot(slot);
    const interval = setInterval(() => {
      const newSlot = getCurrentSlot();
      if (newSlot !== currentSlot) setCurrentSlot(newSlot);
    }, 60000);
    return () => clearInterval(interval);
  }, [getCurrentSlot, currentSlot]);

  const handleOpenModal = (e, product = null) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (product) {
      setEditingProduct(product);
      setFormData({
        name_en: product.name_en,
        name_ta: product.name_ta,
        price: product.price,
        unit_id: product.unit_id,
        unit_ids: Array.isArray(product.unit_ids) ? product.unit_ids : (product.unit_id ? [product.unit_id] : []),
        is_active: product.is_active,
        image: null,
        time_slot: Array.isArray(product.time_slot) ? product.time_slot : (product.time_slot ? [product.time_slot] : [])
      });
      const imageUrl = product.image_path ? getImageUrl(product.image_path) : null;
      setImagePreview(imageUrl);
    } else {
      setEditingProduct(null);
      setFormData({
        name_en: '',
        name_ta: '',
        price: '',
        unit_id: '',
        unit_ids: [],
        is_active: true,
        image: null,
        time_slot: [getCurrentSlot()].filter(slot => slot !== 'Closed')
      });
      setImagePreview(null);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingProduct(null);
    setFormData({
      name_en: '',
      name_ta: '',
      price: '',
      unit_id: '',
      unit_ids: [],
      is_active: true,
      image: null,
      time_slot: []
    });
    setImagePreview(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, image: file });
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (formData.unit_ids.length === 0) {
      alert('Please select at least one unit for this product.');
      return;
    }

    setSubmitting(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name_en', formData.name_en);
      formDataToSend.append('name_ta', formData.name_ta);
      formDataToSend.append('price', formData.price);
      formDataToSend.append('unit_id', formData.unit_ids[0]);
      formDataToSend.append('unit_ids', JSON.stringify(formData.unit_ids));
      formDataToSend.append('is_active', formData.is_active);
      formDataToSend.append('time_slot', JSON.stringify(formData.time_slot.map(t => t.trim())));
      if (formData.image) {
        formDataToSend.append('image', formData.image);
      }

      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        await api.post('/products', formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      handleCloseModal();
      fetchProducts(true);
    } catch (error) {
      console.error('Save product error:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to save product. Please try again.';
      alert(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (e, id) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) return;

    try {
      const response = await api.delete(`/products/${id}`);
      if (response.data.success) {
        alert(response.data.message || 'Product deleted successfully.');
        fetchProducts(true);
      }
    } catch (error) {
      console.error('Delete product error:', error);
      const errorMessage = error.response?.data?.error || 'Failed to delete product. Please try again.';
      alert(errorMessage);
    }
  };

  const handleToggleActive = async (e, product) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name_en', product.name_en);
      formDataToSend.append('name_ta', product.name_ta);
      formDataToSend.append('price', product.price);
      formDataToSend.append('unit_id', product.unit_id);
      formDataToSend.append('unit_ids', JSON.stringify(product.unit_ids || []));
      formDataToSend.append('is_active', !product.is_active);
      formDataToSend.append('time_slot', JSON.stringify(product.time_slot || []));

      await api.put(`/products/${product.id}`, formDataToSend, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      fetchProducts(true);
    } catch (error) {
      console.error('Toggle active error:', error);
      alert('Failed to update product. Please try again.');
    }
  };

  const handleOpenTimeModal = (e, timeCategory = null) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (timeCategory) {
      setEditingTimeCategory(timeCategory);
      setTimeFormData({
        name: timeCategory.name,
        opening_time: timeCategory.opening_time,
        closing_time: timeCategory.closing_time,
        is_active: timeCategory.is_active
      });
    } else {
      setEditingTimeCategory(null);
      setTimeFormData({
        name: '',
        opening_time: '',
        closing_time: '',
        is_active: true
      });
    }
    setShowTimeModal(true);
  };

  const handleCloseTimeModal = () => {
    setShowTimeModal(false);
    setEditingTimeCategory(null);
    setTimeFormData({
      name: '',
      opening_time: '',
      closing_time: '',
      is_active: true
    });
  };

  const handleTimeSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!timeFormData.name || !timeFormData.opening_time || !timeFormData.closing_time) {
      alert('Please fill in all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingTimeCategory) {
        await api.put(`/time-categories/${editingTimeCategory.id}`, timeFormData);
      } else {
        await api.post('/time-categories', timeFormData);
      }

      handleCloseTimeModal();
      fetchTimeCategories();
    } catch (error) {
      console.error('Save time category error:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to save time category.';
      alert(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTimeCategory = async (e, id) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!confirm('Are you sure you want to delete this time category?')) return;

    try {
      await api.delete(`/time-categories/${id}`);
      fetchTimeCategories();
    } catch (error) {
      console.error('Delete time category error:', error);
      alert('Failed to delete time category.');
    }
  };

  const handleToggleTimeActive = async (e, timeCategory) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    try {
      await api.put(`/time-categories/${timeCategory.id}`, {
        ...timeCategory,
        is_active: !timeCategory.is_active
      });
      fetchTimeCategories();
    } catch (error) {
      console.error('Toggle time category active error:', error);
      alert('Failed to update time category.');
    }
  };

  if (loading) {
    return (
      <Layout>
        <Loading />
      </Layout>
    );
  }

  const getImageUrl = (path) => {
    if (!path) return noImage;
    if (path.startsWith('data:') || path.startsWith('http')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${API_BASE_URL}${cleanPath}`;
  };

  return (
    <Layout showThemeToggle={false}>
      <AdminNavbar>
        <div className={`min-h-screen p-3 md:p-6 transition-all duration-300 ease-in-out ${isDark
          ? 'bg-gradient-to-br from-slate-900 via-[#0f172a] to-black text-white'
          : 'bg-gradient-to-br from-amber-100 via-white to-slate-100 text-gray-900'
          }`}>
          <div className="max-w-7xl mx-auto">
            {/* Header Section - Responsive */}
            <div className="flex flex-col sm:flex-row justify-between items-center mb-4 md:mb-6 gap-3 md:gap-4">
              <div className="flex items-center justify-between w-full sm:w-auto">
                <div>
                  <h1 className={`text-2xl md:text-3xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Products
                  </h1>
                  <p className={`text-xs md:text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                    Manage your inventory efficiently
                  </p>
                </div>

                {/* Mobile Menu Toggle */}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="sm:hidden p-2 rounded-lg"
                >
                  {mobileMenuOpen ? (
                    <FaTimes className={`text-xl ${isDark ? 'text-slate-300' : 'text-slate-700'}`} />
                  ) : (
                    <FaBars className={`text-xl ${isDark ? 'text-slate-300' : 'text-slate-700'}`} />
                  )}
                </button>
              </div>

              {/* Action Buttons - Responsive */}
              <div className={`${mobileMenuOpen ? 'flex' : 'hidden'} sm:flex flex-col sm:flex-row gap-2 md:gap-3 w-full sm:w-auto mt-3 sm:mt-0`}>
                {currentUser?.role === 'admin' && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => handleOpenTimeModal(e)}
                      className={`flex items-center justify-center gap-2 px-3 md:px-5 py-2.5 md:py-3 rounded-xl font-bold shadow-lg transition hover:scale-105 ${isDark
                        ? 'bg-slate-800 text-primary border border-primary/30 hover:bg-slate-700'
                        : 'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50'}`}
                    >
                      <FaClock className="text-sm md:text-base" />
                      <span className="text-sm md:text-base">Time Master</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleOpenModal(e)}
                      className="flex items-center justify-center gap-2 px-3 md:px-5 py-2.5 md:py-3 rounded-xl
                             !bg-[#fac639] text-slate-900 font-bold
                             shadow-lg shadow-primary/30
                             hover:!bg-[#e9b62f] hover:scale-105 transition"
                    >
                      <FaPlus className="text-sm md:text-base" />
                      <span className="text-sm md:text-base">Add Product</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Products Grid Section */}
            {currentSlot === 'Closed' || !currentSlot ? (
              <div className={`py-8 md:py-12 flex flex-col items-center justify-center rounded-2xl md:rounded-3xl border-2 border-dashed ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="text-3xl md:text-4xl mb-3 md:mb-4">🌙</div>
                <h3 className={`text-lg md:text-xl font-bold mb-2 text-center ${isDark ? 'text-white' : 'text-gray-900'}`}>Store is Currently Closed</h3>
                <p className={`text-xs md:text-sm font-medium text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  {timeCategories.length === 0
                    ? 'No time categories configured. Click "Time Master" to add time slots.'
                    : 'Products will appear during their assigned time slots.'}
                </p>
              </div>
            ) : (
              <div className={`p-4 md:p-6 rounded-2xl md:rounded-[2.5rem] transition-all duration-500 ${isDark ? 'bg-slate-900/40 border-2 border-primary/50' : 'bg-primary/10 border-2 border-primary/30'}`}>
                {/* Current Time Slot Header - Responsive */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 md:mb-6 border-b border-slate-700/20 pb-3 md:pb-4">
                  <div className="flex items-center gap-3 md:gap-4 mb-3 sm:mb-0">
                    <span className="text-2xl md:text-3xl">{getTimeSlotIcon(currentSlot)}</span>
                    <div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <h2 className={`text-xl md:text-2xl font-black tracking-tight flex items-center gap-2 ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                          {currentSlot}
                        </h2>
                        <span className={`flex items-center gap-1.5 px-2 md:px-3 py-1 md:py-1.5 rounded-full shadow-lg text-[9px] md:text-[10px] font-black uppercase tracking-wider animate-pulse ${isDark
                          ? 'bg-emerald-500 text-white shadow-emerald-500/40'
                          : 'bg-emerald-600 text-white shadow-emerald-600/30'}`}>
                          <span className="w-1.5 h-1.5 md:w-2 md:h-2 bg-white rounded-full animate-ping"></span>
                          Active Now
                        </span>
                      </div>
                      <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {timeCategories.find(c => c.name === currentSlot)?.opening_time} – {timeCategories.find(c => c.name === currentSlot)?.closing_time}
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs md:text-sm px-3 md:px-4 py-1 rounded-full font-bold shadow-inner ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-white text-slate-600 border border-slate-100'}`}>
                    {products.length} {products.length === 1 ? 'Item' : 'Items'}
                  </span>
                </div>

                {/* Products Grid - Responsive */}
                {products.length === 0 ? (
                  <div className={`py-8 md:py-12 flex flex-col items-center justify-center rounded-2xl md:rounded-3xl border-2 border-dashed ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                    <p className={`text-sm font-medium text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                      No products assigned to {currentSlot} time slot yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
                    {products.map((product) => (
                      <div
                        key={product.id}
                        className={`group relative flex flex-col rounded-xl md:rounded-xl overflow-hidden p-3 md:p-4 transition-all duration-500 ${isDark
                          ? 'bg-slate-900 text-white shadow-lg shadow-black/30'
                          : 'bg-white text-gray-900 border border-gray-200 shadow-sm'
                          }`}
                      >
                        {/* Image Area - Responsive */}
                        <div className={`relative h-28 md:h-36 flex items-center justify-center p-2 md:p-3 transition-colors duration-500 ${isDark ? 'bg-gradient-to-b from-slate-800/80 to-slate-900' : 'bg-gradient-to-b from-blue-50/80 to-white'}`}>
                          <div className={`relative h-20 w-20 md:h-24 md:w-24 rounded-full p-1 shadow-xl transition-transform duration-500 group-hover:scale-105 group-hover:rotate-2 ${isDark ? 'bg-gradient-to-br from-slate-700 to-slate-800' : 'bg-white'}`}>
                            <div className="w-full h-full rounded-full overflow-hidden border-2 border-transparent relative z-10">
                              <img
                                src={getImageUrl(product.image_path)}
                                alt={product.name_en}
                                className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-110"
                                onError={(e) => { e.target.src = noImage; }}
                              />
                            </div>
                          </div>
                          <div className={`absolute top-2 right-2 md:top-3 md:right-3 px-2 py-0.5 md:px-2.5 md:py-1 rounded-full text-[8px] md:text-[10px] font-bold uppercase tracking-wider shadow-md z-20 ${product.is_active
                            ? 'bg-emerald-500 text-white shadow-emerald-500/20'
                            : 'bg-rose-500 text-white shadow-rose-500/20'
                            }`}>
                            {product.is_active ? 'Active' : 'Inactive'}
                          </div>
                        </div>

                        {/* Content Area - Responsive */}
                        <div className="p-3 md:p-4 flex flex-col flex-1">
                          <div className="flex justify-between items-start mb-1 group-hover:translate-x-1 transition-transform">
                            <div className="flex-1 min-w-0">
                              <h3 className={`font-extrabold text-base md:text-lg leading-snug mb-1 truncate ${isDark ? 'text-white' : '!text-black'}`} title={product.name_en}>
                                {product.name_en}
                              </h3>
                              <h4 className={`text-xs font-semibold tracking-wide truncate ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                                {product.name_ta}
                              </h4>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 md:gap-2 mb-2">
                            <div className="flex text-yellow-400 text-[8px] md:text-[10px] shadow-sm">
                              {'★'.repeat(5)}
                            </div>
                            <span className={`text-[8px] md:text-[9px] font-semibold tracking-wide uppercase px-1.5 py-0.5 rounded-full ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-gray-100 text-gray-600'}`}>
                              In Stock
                            </span>
                          </div>

                          <div className="mt-auto flex items-end justify-between">
                            <div>
                              <span className="text-[8px] md:text-[10px] text-slate-500">Price</span>
                              <h1 className={`text-xl md:text-2xl lg:text-3xl font-bold italic tracking-tighter ${isDark ? 'text-primary' : 'text-primary-dark'}`}>
                                ₹{product.price ? parseFloat(product.price).toFixed(2) : '0.00'}
                              </h1>
                              <div className="text-[8px] md:text-[9px] text-slate-500">
                                / {product.unit_ids && product.unit_ids.length > 0
                                  ? units.filter(u => product.unit_ids.includes(u.id)).map(u => u.name).join(', ')
                                  : product.unit?.name || 'No Unit'}
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons - Responsive */}
                          {currentUser?.role === 'admin' && (
                            <div className="mt-2 grid grid-cols-3 gap-1 md:gap-1.5 opacity-100 translate-y-0 transition-all duration-300">
                              <button
                                type="button"
                                onClick={(e) => handleOpenModal(e, product)}
                                className={`flex items-center justify-center p-1.5 md:p-2 rounded-lg font-medium transition-all duration-300 ${isDark ? 'bg-slate-800 text-indigo-400 hover:bg-slate-700 hover:text-indigo-300' : 'bg-slate-100 text-indigo-600 hover:bg-slate-200'}`}
                                title="Edit"
                              >
                                <FaEdit className="text-xs md:text-sm" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleToggleActive(e, product)}
                                className={`flex items-center justify-center p-1.5 md:p-2 rounded-lg font-medium transition-all duration-300 ${product.is_active
                                  ? (isDark
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-500 hover:text-slate-900 shadow-lg shadow-emerald-500/20'
                                    : 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/40 hover:bg-emerald-600 active:scale-95')
                                  : (isDark
                                    ? 'bg-slate-800 text-slate-500 hover:bg-slate-700 hover:text-slate-300 border border-slate-700'
                                    : 'bg-slate-50 text-slate-400 hover:bg-slate-200 hover:text-slate-600 border border-slate-200')
                                  }`}
                                title={product.is_active ? "Deactivate" : "Activate"}
                              >
                                {product.is_active ? <FaToggleOn className="text-sm md:text-base" /> : <FaToggleOff className="text-sm md:text-base" />}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleDelete(e, product.id)}
                                className={`flex items-center justify-center p-1.5 md:p-2 rounded-lg font-medium transition-all duration-300 ${isDark ? 'bg-slate-800 text-rose-400 hover:bg-slate-700 hover:text-rose-300' : 'bg-slate-100 text-rose-600 hover:bg-slate-200'}`}
                                title="Delete"
                              >
                                <FaTrash className="text-xs md:text-sm" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Product Modal - Responsive */}
            {showModal && (
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-2 md:p-4">
                <div className={`w-full max-w-2xl lg:max-w-3xl rounded-xl md:rounded-3xl overflow-hidden shadow-2xl transition-all duration-300 max-h-[90vh] overflow-y-auto
                ${isDark ? 'bg-slate-900 border border-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-900'}`}>
                  {/* Modal Header */}
                  <div className="relative px-4 md:px-8 py-4 md:py-5 bg-[#fac639] text-slate-900">
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight">
                          {editingProduct ? 'Edit Product' : 'New Product'}
                        </h2>
                        <p className="text-[9px] md:text-[10px] font-bold opacity-70 uppercase tracking-widest">
                          {editingProduct ? 'Update existing item' : 'Add to inventory'}
                        </p>
                      </div>
                      <button
                        onClick={handleCloseModal}
                        className="p-1 md:p-2 hover:bg-black/10 rounded-full transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Modal Body */}
                  <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-3 md:space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                      {/* Image Upload - Full width on mobile */}
                      <div className="col-span-1 sm:col-span-2">
                        <label className={`block text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Product Image</label>
                        <div className={`relative flex flex-col items-center justify-center h-36 md:h-44 w-36 md:w-44 mx-auto rounded-full border-2 border-dashed transition-all duration-300 group overflow-hidden ${isDark
                          ? 'border-slate-700 bg-slate-800/50 hover:border-primary/50'
                          : 'border-slate-200 bg-slate-50 hover:border-primary/50'
                          }`}>
                          {imagePreview ? (
                            <div className="relative">
                              <div className={`w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 shadow-lg ${isDark ? 'border-slate-700' : 'border-white'}`}>
                                <img
                                  src={imagePreview}
                                  alt="Preview"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 rounded-full cursor-pointer">
                                <span className="text-white text-xs font-semibold">Change</span>
                              </div>
                            </div>
                          ) : (
                            <div className="text-center p-4 md:p-6 transition-transform transform group-hover:scale-110">
                              <span className="text-3xl md:text-4xl block mb-1 md:mb-2 opacity-50"></span>
                              <p className="text-xs font-medium opacity-70">Click to upload photo</p>
                              <p className="text-[9px] md:text-[10px] mt-1 opacity-50">Supports JPG, PNG</p>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Form Fields - Stack on mobile, 2 columns on desktop */}
                      <div>
                        <label className={`block text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-1 md:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Name (English)</label>
                        <input
                          type="text"
                          value={formData.name_en}
                          onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                          placeholder="e.g. Tomato"
                          className={`w-full px-3 md:px-4 py-2.5 md:py-3 rounded-lg md:rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200 text-sm md:text-base
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                          required
                        />
                      </div>
                      <div>
                        <label className={`block text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-1 md:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Name (Tamil)</label>
                        <input
                          type="text"
                          value={formData.name_ta}
                          onChange={(e) => setFormData({ ...formData, name_ta: e.target.value })}
                          placeholder="e.g. தக்காளி"
                          className={`w-full px-3 md:px-4 py-2.5 md:py-3 rounded-lg md:rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200 text-sm md:text-base
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                          required
                        />
                      </div>
                      <div>
                        <label className={`block text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-1 md:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Price</label>
                        <div className="relative">
                          <span className={`absolute left-3 md:left-4 top-1/2 -translate-y-1/2 font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>₹</span>
                          <input
                            type="number"
                            step="0.01"
                            value={formData.price}
                            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                            placeholder="0.00"
                            className={`w-full pl-7 md:pl-8 pr-3 md:pr-4 py-2.5 md:py-3 rounded-lg md:rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200 text-sm md:text-base
                            ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                            required
                          />
                        </div>
                      </div>

                      {/* Units Dropdown - Full width on mobile */}
                      <div className="col-span-1 sm:col-span-2 relative" ref={dropdownRef}>
                        <label className={`block text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-1 md:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Units</label>
                        <div
                          onClick={() => setDropdownOpen(!dropdownOpen)}
                          className={`w-full px-3 md:px-4 py-2.5 md:py-3 rounded-lg md:rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-200 text-sm md:text-base
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}
                          ${dropdownOpen ? 'ring-2 ring-primary border-primary' : ''}`}
                        >
                          <span className="text-sm font-medium truncate">
                            {formData.unit_ids.length === 0
                              ? 'Select Units'
                              : `${formData.unit_ids.length} ${formData.unit_ids.length === 1 ? 'Unit' : 'Units'} Selected`}
                          </span>
                          <FaChevronDown className={`transition-transform duration-200 ${dropdownOpen ? 'rotate-180 text-primary' : (isDark ? 'text-slate-500' : 'text-slate-400')}`} />
                        </div>

                        {dropdownOpen && (
                          <div className={`absolute z-[60] left-0 right-0 mt-1 md:mt-2 p-2 md:p-3 rounded-xl md:rounded-2xl shadow-2xl border animate-in fade-in slide-in-from-top-2 duration-200 max-h-48 overflow-y-auto
                          ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 md:gap-2">
                              {units.map((unit) => (
                                <label
                                  key={unit.id}
                                  className={`flex items-center gap-2 md:gap-3 p-2 md:p-2.5 rounded-lg md:rounded-xl border transition-all duration-200 cursor-pointer ${formData.unit_ids.includes(unit.id)
                                    ? (isDark
                                      ? 'border-primary/50 bg-primary/10 text-primary'
                                      : 'border-primary/30 bg-primary/5 text-slate-900')
                                    : (isDark
                                      ? 'border-slate-800 bg-slate-800/30 text-slate-500 hover:border-slate-700'
                                      : 'border-slate-50 bg-slate-50/50 text-slate-400 hover:border-slate-100')
                                    }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={formData.unit_ids.includes(unit.id)}
                                    onChange={(e) => {
                                      const newUnitIds = e.target.checked
                                        ? [...formData.unit_ids, unit.id]
                                        : formData.unit_ids.filter(id => id !== unit.id);
                                      setFormData({ ...formData, unit_ids: newUnitIds });
                                    }}
                                    className="w-4 h-4 rounded border-2 border-current text-primary focus:ring-primary focus:ring-offset-0 cursor-pointer"
                                  />
                                  <span className="text-xs md:text-[11px] font-black uppercase tracking-wider truncate">
                                    {unit.name}
                                  </span>
                                </label>
                              ))}
                            </div>
                            {units.length === 0 && (
                              <div className="text-center py-3 md:py-4 text-xs opacity-50">No units available</div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Time Slots Dropdown - Full width on mobile */}
                      <div className="col-span-1 sm:col-span-2 relative" ref={timeDropdownRef}>
                        <label className={`block text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-1 md:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Availability Time</label>
                        <div
                          onClick={() => setTimeDropdownOpen(!timeDropdownOpen)}
                          className={`w-full px-3 md:px-4 py-2.5 md:py-3 rounded-lg md:rounded-xl border flex items-center justify-between cursor-pointer transition-all duration-200 text-sm md:text-base
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}
                          ${timeDropdownOpen ? 'ring-2 ring-primary border-primary' : ''}`}
                        >
                          <span className="text-sm font-medium truncate">
                            {formData.time_slot.length === 0
                              ? 'Select Time Slots'
                              : `${formData.time_slot.length} ${formData.time_slot.length === 1 ? 'Slot' : 'Slots'} Selected`}
                          </span>
                          <FaChevronDown className={`transition-transform duration-200 ${timeDropdownOpen ? 'rotate-180 text-primary' : (isDark ? 'text-slate-500' : 'text-slate-400')}`} />
                        </div>

                        {timeDropdownOpen && (
                          <div className={`absolute z-[60] left-0 right-0 mt-1 md:mt-2 p-2 md:p-3 rounded-xl md:rounded-2xl shadow-2xl border animate-in fade-in slide-in-from-top-2 duration-200 max-h-48 overflow-y-auto
                          ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 md:gap-2">
                              {timeCategories.filter(cat => cat.is_active).map((timeCat) => (
                                <label
                                  key={timeCat.id}
                                  className={`flex items-center gap-2 md:gap-3 p-2 md:p-2.5 rounded-lg md:rounded-xl border transition-all duration-200 cursor-pointer ${formData.time_slot.includes(timeCat.name)
                                    ? (isDark
                                      ? 'border-primary/50 bg-primary/10 text-primary'
                                      : 'border-primary/30 bg-primary/5 text-slate-900')
                                    : (isDark
                                      ? 'border-slate-800 bg-slate-800/30 text-slate-500 hover:border-slate-700'
                                      : 'border-slate-50 bg-slate-50/50 text-slate-400 hover:border-slate-100')
                                    }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={formData.time_slot.includes(timeCat.name)}
                                    onChange={(e) => {
                                      const newTimeSlots = e.target.checked
                                        ? [...formData.time_slot, timeCat.name]
                                        : formData.time_slot.filter(t => t !== timeCat.name);
                                      setFormData({ ...formData, time_slot: newTimeSlots });
                                    }}
                                    className="w-4 h-4 rounded border-2 border-current text-primary focus:ring-primary focus:ring-offset-0 cursor-pointer"
                                  />
                                  <div className="flex items-center gap-2">
                                    <span className="text-lg md:text-xl">
                                      {getTimeSlotIcon(timeCat.name)}
                                    </span>
                                    <div className="min-w-0">
                                      <span className="text-xs md:text-[11px] font-black uppercase tracking-wider block truncate">
                                        {timeCat.name}
                                      </span>
                                      <span className={`text-[9px] md:text-[9px] ${isDark ? 'text-slate-500' : 'text-slate-400'} truncate`}>
                                        {timeCat.opening_time} - {timeCat.closing_time}
                                      </span>
                                    </div>
                                  </div>
                                </label>
                              ))}
                            </div>
                            {timeCategories.filter(cat => cat.is_active).length === 0 && (
                              <div className="text-center py-3 md:py-4 text-xs opacity-50">
                                No time slots available. Add them in Time Master.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Active Toggle */}
                    <div className={`flex items-center gap-3 p-3 md:p-4 rounded-lg md:rounded-xl border-2 border-dashed transition-colors
                    ${formData.is_active
                        ? (isDark ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700')
                        : (isDark ? 'bg-slate-800/50 border-slate-700 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-500')
                      }`}>
                      <div className="relative flex items-center">
                        <input
                          type="checkbox"
                          id="isActive"
                          checked={formData.is_active}
                          onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                          className="w-5 h-5 rounded border-2 border-current text-emerald-500 focus:ring-emerald-500 cursor-pointer transition-all"
                        />
                      </div>
                      <label htmlFor="isActive" className="cursor-pointer select-none text-xs md:text-sm font-black uppercase tracking-wide">
                        {formData.is_active ? 'Product is Active' : 'Product is Inactive'}
                      </label>
                    </div>

                    {/* Form Buttons - Responsive */}
                    <div className="flex flex-col sm:flex-row gap-2 md:gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-[2] py-3 md:py-4 rounded-xl !bg-[#fac639] text-slate-900 font-black uppercase tracking-wider text-sm md:text-base shadow-lg shadow-primary/30 hover:!bg-[#e9b62f] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:grayscale"
                      >
                        {submitting ? 'Processing...' : editingProduct ? 'Update Item' : 'Create Item'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCloseModal}
                        className={`flex-1 py-3 md:py-4 rounded-xl font-bold uppercase tracking-wider text-sm md:text-base transition-all
                        ${isDark ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Time Master Modal - Responsive */}
            {showTimeModal && (
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-2 md:p-4">
                <div className={`w-full max-w-3xl lg:max-w-4xl rounded-xl md:rounded-3xl overflow-hidden shadow-2xl transition-all duration-300 max-h-[90vh] overflow-y-auto
                ${isDark ? 'bg-slate-900 border border-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-900'}`}>
                  {/* Modal Header */}
                  <div className="relative px-4 md:px-8 py-4 md:py-5 bg-[#fac639] text-slate-900">
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight flex items-center gap-2">
                          <FaClock /> Time Master
                        </h2>
                        <p className="text-[9px] md:text-[10px] font-bold opacity-70 uppercase tracking-widest">
                          Manage time categories for products
                        </p>
                      </div>
                      <button
                        onClick={handleCloseTimeModal}
                        className="p-1 md:p-2 hover:bg-black/10 rounded-full transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Modal Body */}
                  <div className="p-4 md:p-6">
                    {/* Time Category Form - Responsive */}
                    <form onSubmit={handleTimeSubmit} className="mb-4 md:mb-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 items-end">
                        <div className="sm:col-span-2 lg:col-span-1">
                          <label className={`block text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-1 md:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Category Name
                          </label>
                          <select
                            value={timeFormData.name}
                            onChange={(e) => {
                              const selectedName = e.target.value;
                              if (selectedName === 'Full Day') {
                                setTimeFormData({
                                  ...timeFormData,
                                  name: selectedName,
                                  opening_time: '12:00 AM',
                                  closing_time: '11:59 PM'
                                });
                              } else {
                                setTimeFormData({ ...timeFormData, name: selectedName });
                              }
                            }}
                            className={`w-full px-3 md:px-4 py-2.5 md:py-3 rounded-lg md:rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200 text-sm md:text-base
                            ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                            required
                          >
                            <option value="">Select...</option>
                            <option value="Morning">Morning</option>
                            <option value="Afternoon">Afternoon</option>
                            <option value="Evening">Evening</option>
                            <option value="Night">Night</option>
                            <option value="Full Day">Full Day</option>
                          </select>
                        </div>
                        <div>
                          <label className={`block text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-1 md:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Opening Time
                          </label>
                          <input
                            type="text"
                            value={timeFormData.opening_time}
                            onChange={(e) => setTimeFormData({ ...timeFormData, opening_time: e.target.value })}
                            placeholder="e.g. 6:00 AM"
                            className={`w-full px-3 md:px-4 py-2.5 md:py-3 rounded-lg md:rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200 text-sm md:text-base
                            ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                            required
                          />
                        </div>
                        <div>
                          <label className={`block text-[9px] md:text-[10px] font-black uppercase tracking-widest mb-1 md:mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Closing Time
                          </label>
                          <input
                            type="text"
                            value={timeFormData.closing_time}
                            onChange={(e) => setTimeFormData({ ...timeFormData, closing_time: e.target.value })}
                            placeholder="e.g. 12:00 PM"
                            className={`w-full px-3 md:px-4 py-2.5 md:py-3 rounded-lg md:rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200 text-sm md:text-base
                            ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                            required
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={submitting}
                            className="flex-1 py-2.5 md:py-3 rounded-xl !bg-[#fac639] text-slate-900 font-bold text-sm md:text-base shadow-lg hover:!bg-[#e9b62f] transition-all disabled:opacity-50"
                          >
                            {submitting ? '...' : editingTimeCategory ? 'Update' : 'Add'}
                          </button>
                          {editingTimeCategory && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTimeCategory(null);
                                setTimeFormData({ name: '', opening_time: '', closing_time: '', is_active: true });
                              }}
                              className={`px-3 md:px-4 py-2.5 md:py-3 rounded-xl font-bold text-sm md:text-base transition-all ${isDark ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </form>

                    {/* Time Categories List - Responsive */}
                    <div className={`rounded-xl md:rounded-2xl border overflow-hidden ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                      <div className={`hidden md:grid md:grid-cols-6 gap-4 px-4 py-3 text-[10px] font-black uppercase tracking-widest ${isDark ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                        <div>Icon</div>
                        <div>Name</div>
                        <div>Opening</div>
                        <div>Closing</div>
                        <div>Status</div>
                        <div>Actions</div>
                      </div>

                      {/* Mobile Header */}
                      <div className={`md:hidden px-3 py-2 text-[10px] font-black uppercase tracking-widest ${isDark ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                        Time Categories
                      </div>

                      {timeCategories.length === 0 ? (
                        <div className={`p-6 md:p-8 text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                          <FaClock className="text-3xl md:text-4xl mx-auto mb-2 md:mb-3 opacity-30" />
                          <p className="text-sm font-medium">No time categories yet</p>
                          <p className="text-xs opacity-70">Add Morning, Afternoon, Evening, or Night slots above</p>
                        </div>
                      ) : (
                        timeCategories.map((cat) => (
                          <div key={cat.id} className={`md:grid md:grid-cols-6 gap-4 px-3 md:px-4 py-3 md:py-4 items-center border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                            {/* Mobile View */}
                            <div className="md:hidden flex flex-col gap-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <span className="text-2xl">{getTimeSlotIcon(cat.name)}</span>
                                  <div>
                                    <div className="font-bold">{cat.name}</div>
                                    <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                      {cat.opening_time} - {cat.closing_time}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleTimeActive(e, cat)}
                                  className={`px-2 py-1 rounded-full text-[9px] font-bold uppercase ${cat.is_active
                                    ? 'bg-emerald-500/20 text-emerald-500'
                                    : 'bg-slate-500/20 text-slate-500'}`}
                                >
                                  {cat.is_active ? 'Active' : 'Inactive'}
                                </button>
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => handleOpenTimeModal(e, cat)}
                                  className={`p-2 rounded-lg transition-all ${isDark ? 'bg-slate-800 text-indigo-400 hover:bg-slate-700' : 'bg-slate-100 text-indigo-600 hover:bg-slate-200'}`}
                                >
                                  <FaEdit />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteTimeCategory(e, cat.id)}
                                  className={`p-2 rounded-lg transition-all ${isDark ? 'bg-slate-800 text-rose-400 hover:bg-slate-700' : 'bg-slate-100 text-rose-600 hover:bg-slate-200'}`}
                                >
                                  <FaTrash />
                                </button>
                              </div>
                            </div>

                            {/* Desktop View */}
                            <div className="hidden md:block text-2xl">{getTimeSlotIcon(cat.name)}</div>
                            <div className="hidden md:block font-bold">{cat.name}</div>
                            <div className="hidden md:block text-sm">{cat.opening_time}</div>
                            <div className="hidden md:block text-sm">{cat.closing_time}</div>
                            <div className="hidden md:block">
                              <button
                                type="button"
                                onClick={(e) => handleToggleTimeActive(e, cat)}
                                className={`px-2 py-1 rounded-full text-[9px] font-bold uppercase ${cat.is_active
                                  ? 'bg-emerald-500/20 text-emerald-500'
                                  : 'bg-slate-500/20 text-slate-500'}`}
                              >
                                {cat.is_active ? 'Active' : 'Inactive'}
                              </button>
                            </div>
                            <div className="hidden md:flex gap-2">
                              <button
                                type="button"
                                onClick={(e) => handleOpenTimeModal(e, cat)}
                                className={`p-2 rounded-lg transition-all ${isDark ? 'bg-slate-800 text-indigo-400 hover:bg-slate-700' : 'bg-slate-100 text-indigo-600 hover:bg-slate-200'}`}
                              >
                                <FaEdit />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleDeleteTimeCategory(e, cat.id)}
                                className={`p-2 rounded-lg transition-all ${isDark ? 'bg-slate-800 text-rose-400 hover:bg-slate-700' : 'bg-slate-100 text-rose-600 hover:bg-slate-200'}`}
                              >
                                <FaTrash />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </AdminNavbar>
    </Layout>
  );
};

export default Products;