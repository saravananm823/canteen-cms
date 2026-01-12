import { useState, useEffect } from 'react';
import AdminNavbar from '../../components/AdminNavbar.jsx';
import Layout from '../../components/Layout.jsx';
import Loading from '../../components/Loading.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import api, { API_BASE_URL } from '../../config/api.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import noImage from '../../assets/No_image.png';
import { FaTrash, FaSun } from 'react-icons/fa';
import { useCallback } from 'react';

// Helper to format a JS Date as YYYY-MM-DD using local time (no UTC shift)
const toLocalDateString = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const AdminCheckout = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [units, setUnits] = useState([]);
  const [selectedUnitId, setSelectedUnitId] = useState(() => {
    const saved = localStorage.getItem('lastSelectedUnitId');
    return saved ? parseInt(saved) : null;
  });
  const [products, setProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedDates, setSelectedDates] = useState([]);
  const [paymentMode, setPaymentMode] = useState('CASH'); // CASH | FREE | GUEST
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false); // prevent double submits
  const [currentSlot, setCurrentSlot] = useState('');

  const [timeCategories, setTimeCategories] = useState([]);

  // Fetch time categories
  useEffect(() => {
    const fetchTimeCategories = async () => {
      try {
        const response = await api.get('/time-categories');
        setTimeCategories(response.data);
      } catch (error) {
        console.error('Fetch time categories error:', error);
      }
    };
    fetchTimeCategories();
  }, []);

  const getCurrentSlot = useCallback(() => {
    if (timeCategories.length === 0) return '';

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
        if (currentTimeStr >= open || currentTimeStr < close) return cat.name.trim();
      } else {
        if (currentTimeStr >= open && currentTimeStr < close) return cat.name.trim();
      }
    }
    return 'Closed';
  }, [timeCategories]);

  useEffect(() => {
    const slot = getCurrentSlot();
    setCurrentSlot(slot);
    const interval = setInterval(() => {
      const newSlot = getCurrentSlot();
      if (newSlot !== currentSlot) setCurrentSlot(newSlot);
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [getCurrentSlot, currentSlot]);

  // Calendar state (similar to kiosk, but compact)
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [days, setDays] = useState([]);
  const [selectAllMonth, setSelectAllMonth] = useState(false);

  // Fetch all units on component mount
  useEffect(() => {
    const loadUnits = async () => {
      try {
        const response = await api.get('/units?is_active=true');
        setUnits(response.data);
        if (response.data.length > 0 && !selectedUnitId) {
          setSelectedUnitId(response.data[0].id);
        }
      } catch (error) {
        console.error('Admin checkout units error:', error);
        alert('Failed to load units.');
      }
    };

    loadUnits();
  }, []);

  // Load products when selected unit changes
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);
        if (!selectedUnitId) {
          setProducts([]);
          setLoading(false);
          return;
        }
        // Warm up printer connection for the selected unit (ignore failures)
        api
          .get(`/printer/ping${selectedUnitId ? `?unit_id=${selectedUnitId}` : ''}`)
          .catch((err) => {
            console.warn('[Printer Ping] Admin warm-up failed:', err?.message || err);
          });

        const response = await api.get(`/products?unit_id=${selectedUnitId}&is_active=true`);
        // API returns { products: [...], currentSlot: ..., serverTime: ... }
        const data = response.data.products || [];
        setProducts(Array.isArray(data) ? data : []);

        // Clear selected products when unit changes
        setSelectedProducts([]);
      } catch (error) {
        console.error('Admin checkout products error:', error);
        alert('Failed to load products for admin checkout.');
      } finally {
        setLoading(false);
      }
    };

    loadProducts();

    // Persist selected unit ID
    if (selectedUnitId) {
      localStorage.setItem('lastSelectedUnitId', selectedUnitId.toString());
    }
  }, [selectedUnitId]);

  const handleDeleteProduct = async (e, id) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) return;

    try {
      const response = await api.delete(`/products/${id}`);
      if (response.data.success) {
        setProducts(prev => prev.filter(p => p.id !== id));
        setSelectedProducts(prev => prev.filter(p => p.id !== id));
      }
    } catch (error) {
      console.error('Delete product error:', error);
      const errorMessage = error.response?.data?.error || 'Failed to delete product. Please try again.';
      alert(errorMessage);
    }
  };

  const adjustProductQuantity = (product, delta) => {
    setSelectedProducts((prev) => {
      const existing = prev.find((p) => p.id === product.id);

      if (!existing && delta > 0) {
        // Add new product with quantity 1
        return [...prev, { ...product, quantity: 1 }];
      }

      if (existing) {
        const newQuantity = (existing.quantity || 1) + delta;
        if (newQuantity <= 0) {
          // Remove product
          return prev.filter((p) => p.id !== product.id);
        }
        // Update quantity
        return prev.map((p) =>
          p.id === product.id ? { ...p, quantity: newQuantity } : p
        );
      }

      return prev;
    });
  };

  const generateCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const calendarDays = [];

    for (let i = 0; i < startingDayOfWeek; i++) {
      calendarDays.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      calendarDays.push(date);
    }

    setDays(calendarDays);
  };

  useEffect(() => {
    generateCalendarDays();
  }, [currentMonth]);

  // Keep select-all checkbox in sync with current month + selectedDates
  useEffect(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthDates = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      date.setHours(0, 0, 0, 0);
      // Exclude Sundays and past dates
      if (date.getDay() !== 0 && date >= today) {
        monthDates.push(toLocalDateString(date));
      }
    }

    const allSelected =
      monthDates.length > 0 && monthDates.every((d) => selectedDates.includes(d));
    setSelectAllMonth(allSelected);
  }, [currentMonth, selectedDates]);

  const toggleDate = (date) => {
    if (!date) return;
    const dateStr = toLocalDateString(date);
    if (selectedDates.includes(dateStr)) {
      setSelectedDates(selectedDates.filter((d) => d !== dateStr));
    } else {
      setSelectedDates([...selectedDates, dateStr]);
    }
  };

  const isDateSelected = (date) => {
    if (!date) return false;
    return selectedDates.includes(toLocalDateString(date));
  };

  const isSunday = (date) => {
    if (!date) return false;
    return date.getDay() === 0;
  };

  const isPastDate = (date) => {
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    return checkDate < today;
  };

  const previousMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
    );
  };

  const nextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
    );
  };

  const handleToggleSelectAll = (event) => {
    const checked = event.target.checked;
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthDates = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      date.setHours(0, 0, 0, 0);
      // Exclude Sundays and past dates
      if (date.getDay() !== 0 && date >= today) {
        monthDates.push(toLocalDateString(date));
      }
    }

    if (checked) {
      const otherDates = selectedDates.filter((d) => !monthDates.includes(d));
      setSelectedDates([...otherDates, ...monthDates]);
      setSelectAllMonth(true);
    } else {
      const remaining = selectedDates.filter((d) => !monthDates.includes(d));
      setSelectedDates(remaining);
      setSelectAllMonth(false);
    }
  };

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const handleSubmit = async () => {
    if (!selectedUnitId) {
      alert('Please select a unit');
      return;
    }
    if (!selectedProducts.length) {
      alert('Select at least one product');
      return;
    }
    if (!selectedDates.length) {
      alert('Select at least one date');
      return;
    }

    try {
      setSubmitting(true);

      // Flatten products based on quantity
      const product_ids = [];
      selectedProducts.forEach(p => {
        const qty = p.quantity || 1;
        for (let i = 0; i < qty; i++) {
          product_ids.push(p.id);
        }
      });

      // 🔥 FIX: Backend does NOT accept UPI at order creation
      const initialMode = paymentMode === 'UPI' ? 'CASH' : paymentMode;

      const createRes = await api.post('/orders', {
        product_ids,
        selected_dates: selectedDates,
        payment_mode: initialMode,
        unit_id: selectedUnitId
      });

      const orderId = createRes.data.order.id;
      const orderCode = createRes.data.order.order_code;

      // Handle actual payment
      if (paymentMode === 'CASH') {
        await api.post(`/orders/${orderId}/pay-cash`);
      } else if (paymentMode === 'UPI') {
        await api.post(`/orders/${orderId}/pay-upi`);
      } else if (paymentMode === 'FREE') {
        await api.post(`/orders/${orderId}/pay-free`);
      } else if (paymentMode === 'GUEST') {
        await api.post(`/orders/${orderId}/pay-guest`);
      }

      alert(`Success! Bill generated for Order: ${orderCode}. The bill should be printing now.`);
      setSelectedProducts([]);
      setSelectedDates([]);
    } catch (error) {
      console.error('Admin checkout error:', error);
      alert(error.response?.data?.error || 'Failed to create admin bill. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <Layout showThemeToggle={false}>
      <AdminNavbar>
        {loading && products.length === 0 ? (
          <Loading />
        ) : (
          <div className={`min-h-screen p-6 transition-all duration-300 ease-in-out ${isDark
            ? 'bg-gradient-to-br from-slate-900 via-[#0f172a] to-black text-white'
            : 'bg-gradient-to-br from-amber-100 via-white to-slate-100 text-gray-900'
            }`}>
            <div className="max-w-5xl mx-auto">
              <h1 className="text-3xl font-bold mb-6">
                Admin Checkout
              </h1>

              <div className="flex flex-col lg:flex-row items-start gap-8">
                <div
                  className={`flex-1 rounded-2xl border p-4 sm:p-6 backdrop-blur-xl ${isDark ? 'bg-slate-900/40 border-slate-800 shadow-black/30 shadow-lg' : 'bg-white/30 border-white/60 shadow-lg'
                    }`}
                >
                  <div className="mb-6">
                    <label className="block text-sm font-semibold mb-2">
                      Select Unit
                    </label>
                    <select
                      value={selectedUnitId || ''}
                      onChange={(e) => setSelectedUnitId(e.target.value ? parseInt(e.target.value) : null)}
                      className={`w-full px-4 py-2.5 rounded-xl border ${isDark
                        ? 'bg-slate-800/50 border-slate-700 text-slate-100 focus:ring-primary/50 focus:border-primary'
                        : 'bg-white/50 border-white/50 text-gray-900 focus:ring-primary focus:border-primary'
                        } text-sm transition-all outline-none`}
                    >
                      <option value="">-- Select Unit --</option>
                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <h2 className="text-xl font-bold mb-4 flex items-center gap-3">
                    Select Products
                    {currentSlot && currentSlot !== 'Closed' && (
                      <span className={`text-[10px] px-3 py-1 rounded-full flex items-center gap-1.5 font-bold uppercase tracking-wider ${isDark ? 'bg-primary/20 text-primary' : 'bg-primary/10 text-primary-dark'}`}>
                        <FaSun className="animate-pulse" /> {currentSlot}
                      </span>
                    )}
                  </h2>

                  {!selectedUnitId ? (
                    <div className="py-12 text-center border-2 border-dashed border-slate-700/20 rounded-2xl">
                      <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>Please select a unit to view products.</p>
                    </div>
                  ) : products.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-slate-700/20 rounded-2xl">
                      <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>No products found for this unit.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 max-h-[calc(100vh-350px)] overflow-y-auto pr-2 custom-scrollbar">
                      {
                        products.map((product) => {
                          const selectedProduct = selectedProducts.find((p) => p.id === product.id);
                          const quantity = selectedProduct ? (selectedProduct.quantity || 1) : 0;

                          return (
                            <div
                              key={product.id}
                              className="relative group"
                            >
                              <div
                                className={`w-full rounded-2xl p-3 text-sm text-left border-2 transition-all duration-300 cursor-pointer ${quantity > 0
                                  ? isDark
                                    ? 'border-primary bg-primary/10 shadow-primary/20 shadow-lg ring-2 ring-primary/30'
                                    : 'border-primary bg-primary/5 ring-2 ring-primary/20 shadow-lg'
                                  : isDark
                                    ? 'border-slate-800 bg-slate-900/40 hover:border-primary/40 hover:bg-slate-800/60'
                                    : 'border-slate-100 bg-white/60 hover:border-primary/40 hover:bg-white/80'
                                  }`}
                                onClick={() => {
                                  if (quantity === 0) adjustProductQuantity(product, 1);
                                }}
                              >
                                <div className={`mb-3 rounded-xl overflow-hidden aspect-square ${isDark ? 'bg-slate-800' : 'bg-gray-100'}`}>
                                  <img
                                    src={product.image_path ? `${API_BASE_URL}${product.image_path}` : noImage}
                                    alt={product.name_en}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                    onError={(e) => {
                                      e.target.src = noImage;
                                    }}
                                  />
                                </div>
                                <div className="space-y-1">
                                  <div className={`font-bold line-clamp-2 leading-tight ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{product.name_en}</div>
                                  {product.name_ta && (
                                    <div className={`text-[11px] font-medium ${isDark ? 'text-slate-500' : 'text-gray-500'} line-clamp-1`}>{product.name_ta}</div>
                                  )}
                                  <div className={`text-lg font-black mt-2 ${isDark ? 'text-primary' : 'text-amber-600'}`}>
                                    ₹{parseFloat(product.price).toFixed(2)}
                                  </div>
                                </div>

                                {quantity > 0 && (
                                  <div className="mt-3 flex items-center justify-between bg-black/20 backdrop-blur-md rounded-xl p-1.5" onClick={(e) => e.stopPropagation()}>
                                    <button
                                      className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all hover:scale-110 active:scale-95 ${isDark ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-white text-black shadow-md hover:bg-gray-50'}`}
                                      onClick={() => adjustProductQuantity(product, -1)}
                                    >
                                      -
                                    </button>
                                    <span className={`font-black text-base px-2 ${isDark ? 'text-white' : 'text-black'}`}>{quantity}</span>
                                    <button
                                      className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all hover:scale-110 active:scale-95 !bg-[#fac639] text-slate-900 shadow-lg shadow-primary/20`}
                                      onClick={() => adjustProductQuantity(product, 1)}
                                    >
                                      +
                                    </button>
                                  </div>
                                )}
                              </div>
                              <button
                                onClick={(e) => handleDeleteProduct(e, product.id)}
                                className="absolute top-2 right-2 p-2 bg-rose-500 text-white rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-rose-600 z-10 shadow-xl hover:scale-110"
                                title="Delete Product"
                              >
                                <FaTrash className="text-xs" />
                              </button>
                            </div>
                          );
                        })
                      }
                    </div>
                  )}
                </div>

                <div className="w-full lg:w-[400px] space-y-6">
                  <div
                    className={`rounded-3xl border p-6 backdrop-blur-xl ${isDark ? 'bg-slate-900/40 border-slate-800 shadow-black/30 shadow-lg' : 'bg-white/30 border-white/60 shadow-lg'
                      }`}
                  >
                    <h2 className="text-xl font-bold mb-4">
                      Select Dates
                    </h2>

                    {/* Month Navigation */}
                    <div className="flex items-center justify-between mb-4 bg-black/5 dark:bg-white/5 rounded-2xl p-2">
                      <button
                        onClick={previousMonth}
                        className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${isDark ? 'text-slate-200 hover:bg-slate-800 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'}`}
                      >
                        ‹
                      </button>
                      <span className="text-sm font-bold uppercase tracking-widest text-primary">
                        {monthNames[currentMonth.getMonth()].slice(0, 3)} {currentMonth.getFullYear()}
                      </span>
                      <button
                        onClick={nextMonth}
                        className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${isDark ? 'text-slate-200 hover:bg-slate-800 hover:text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'}`}
                      >
                        ›
                      </button>
                    </div>

                    {/* Select All Checkbox */}
                    <div className="flex items-center justify-end mb-4">
                      <label className={`flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest cursor-pointer group`}>
                        <span className={isDark ? 'text-slate-400 group-hover:text-primary transition-colors' : 'text-gray-500 group-hover:text-primary transition-colors'}>Select Month</span>
                        <input
                          type="checkbox"
                          checked={selectAllMonth}
                          onChange={handleToggleSelectAll}
                          className="w-5 h-5 accent-primary cursor-pointer rounded-lg"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5 text-[10px] mb-4">
                      {dayNames.map((day) => (
                        <div
                          key={day}
                          className={`text-center font-black uppercase tracking-tighter py-1 ${isDark ? 'text-slate-600' : 'text-gray-400'}`}
                        >
                          {day}
                        </div>
                      ))}
                      {days.map((date, index) => {
                        if (!date) {
                          return (
                            <div key={`empty-${index}`} className="aspect-square" />
                          );
                        }

                        const dateStr = toLocalDateString(date);
                        const selected = isDateSelected(date);
                        const sunday = isSunday(date);
                        const isPast = isPastDate(date);
                        const isDisabled = sunday || isPast;

                        return (
                          <button
                            key={dateStr}
                            onClick={() => !isDisabled && toggleDate(date)}
                            disabled={isDisabled}
                            className={`aspect-square rounded-xl text-xs font-bold transition-all duration-300 ${isDisabled
                                ? isDark
                                  ? 'bg-slate-950/30 text-slate-800 cursor-not-allowed border border-transparent'
                                  : 'bg-gray-50 text-gray-300 cursor-not-allowed border border-transparent'
                                : selected
                                  ? 'bg-[#fac639] text-slate-900 shadow-lg shadow-primary/30 ring-2 ring-primary/50 scale-105 z-10'
                                  : isDark
                                    ? 'bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:border-primary/50 border border-slate-700'
                                    : 'bg-white text-gray-700 hover:bg-primary/5 hover:border-primary/50 border border-gray-100 shadow-sm'
                              }`}
                          >
                            {date.getDate()}
                          </button>
                        );
                      })}
                    </div>

                    <div className={`pt-4 border-t border-dashed border-slate-700/30 flex justify-between items-center`}>
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-gray-500'}`}>Days Selected</span>
                      <span className="text-lg font-black text-primary">{selectedDates.length}</span>
                    </div>
                  </div>

                  <div
                    className={`rounded-3xl border p-6 backdrop-blur-xl ${isDark ? 'bg-slate-900/40 border-slate-800 shadow-black/30 shadow-lg' : 'bg-white/30 border-white/60 shadow-lg'
                      }`}
                  >
                    <h2 className="text-xl font-bold mb-4">
                      Payment Mode
                    </h2>
                    <div className="grid grid-cols-2 gap-3 mb-6">
                      {[
                        { id: 'CASH', label: 'Cash' },
                        { id: 'UPI', label: 'UPI' },
                        { id: 'FREE', label: 'Free' },
                        { id: 'GUEST', label: 'Guest' }
                      ].map((mode) => (
                        <button
                          key={mode.id}
                          onClick={() => setPaymentMode(mode.id)}
                          className={`py-3 px-4 rounded-2xl text-xs font-bold uppercase tracking-widest border-2 transition-all duration-300 ${paymentMode === mode.id
                            ? 'bg-primary/10 border-primary text-primary shadow-lg shadow-primary/10'
                            : isDark
                              ? 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800'
                              : 'bg-white border-gray-100 text-gray-500 hover:border-primary/30'
                            }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>

                    <div className={`p-5 rounded-2xl ${isDark ? 'bg-slate-950/50 border border-slate-800' : 'bg-gray-50 border border-gray-100'} space-y-3`}>
                      <div className="flex justify-between text-xs font-bold uppercase tracking-widest">
                        <span className={isDark ? 'text-slate-500' : 'text-gray-500'}>Items Total:</span>
                        <span className={isDark ? 'text-slate-200' : 'text-gray-900'}>
                          ₹{selectedProducts.reduce((sum, p) => sum + (parseFloat(p.price) * (p.quantity || 1)), 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs font-bold uppercase tracking-widest">
                        <span className={isDark ? 'text-slate-500' : 'text-gray-500'}>Days count:</span>
                        <span className={isDark ? 'text-slate-200' : 'text-gray-900'}>{selectedDates.length}</span>
                      </div>
                      <div className="border-t border-dashed border-slate-700/50 my-3"></div>

                      <div className="flex justify-between items-end">
                        <span className={`text-xs font-black uppercase tracking-widest ${isDark ? 'text-slate-200' : 'text-gray-900'}`}>
                          Total Payable {selectedDates.length > 1 ? '(All Days)' : ''}
                        </span>
                        <span className="text-2xl font-black text-primary leading-none">
                          ₹{(selectedProducts.reduce((sum, p) => sum + (parseFloat(p.price) * (p.quantity || 1)), 0) * (selectedDates.length || 0)).toFixed(2)}
                        </span>
                      </div>

                      {selectedDates.length > 1 && (
                        <p className="text-[10px] text-primary font-bold uppercase mt-2 text-center">
                          * Single payment for all selected days
                        </p>
                      )}
                    </div>

                    <button
                      onClick={handleSubmit}
                      disabled={loading || submitting}
                      className={`w-full mt-6 py-4 rounded-2xl font-black uppercase tracking-widest transition-all duration-500 !bg-[#fac639] text-slate-900 hover:!bg-[#e9b62f] hover:shadow-2xl hover:shadow-primary/40 active:scale-95 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {submitting ? 'Processing…' : 'Create & Print Bill'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </AdminNavbar>
    </Layout >
  );
};

export default AdminCheckout;