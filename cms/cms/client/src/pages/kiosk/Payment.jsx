import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrder } from '../../context/OrderContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import Layout from '../../components/Layout.jsx';
import Loading from '../../components/Loading.jsx';
import api from '../../config/api.js';
import { FaArrowLeft, FaShieldAlt, FaRupeeSign, FaCalendarCheck, FaShoppingBag, FaExclamationTriangle } from 'react-icons/fa';

const Payment = () => {
  const { selectedUnit, selectedProducts, selectedDates, calculatePerDayTotal, clearOrder } = useOrder();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { isDark } = useTheme();

  const [loading, setLoading] = useState(false);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [error, setError] = useState('');
  const [orderId, setOrderId] = useState(null);

  const perDayTotal = calculatePerDayTotal();
  const grandTotal = perDayTotal * selectedDates.length;

  // Load Razorpay Script
  useEffect(() => {
    const loadRazorpay = () => {
      if (window.Razorpay) {
        setRazorpayLoaded(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => setRazorpayLoaded(true);
      script.onerror = () => setError('Razorpay SDK failed to load. Check connection.');
      document.body.appendChild(script);
    };
    loadRazorpay();
  }, []);

  // Validate State
  useEffect(() => {
    if (selectedProducts.length === 0 || selectedDates.length === 0) {
      navigate('/kiosk/products', { replace: true });
    }
  }, [selectedProducts, selectedDates, navigate]);

  const handleBack = () => navigate('/kiosk/calendar');

  const handlePayment = async () => {
    if (!razorpayLoaded) {
      alert('Payment system is initializing. Please wait...');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // 1. Create Order
      const productIds = selectedProducts.flatMap(p => Array(p.quantity || 1).fill(p.id));

      const createResponse = await api.post('/orders', {
        product_ids: productIds,
        selected_dates: selectedDates,
        payment_mode: 'UPI'
      });

      const newOrderId = createResponse.data.order.id;
      setOrderId(newOrderId);

      // 2. Create Razorpay Order
      const razorpayResponse = await api.post(`/orders/${newOrderId}/create-razorpay-order`);
      const { order_id: rpOrderId, amount, key } = razorpayResponse.data;

      // 3. Open Razorpay
      const options = {
        key: key,
        amount: amount,
        currency: 'INR',
        name: 'FlavorSync Canteen',
        description: `Order #${newOrderId}`,
        order_id: rpOrderId,
        prefill: {
          name: user?.name || 'Customer',
          contact: user?.phone || '9999999999'
        },
        theme: { color: '#f97316' }, // Orange theme
        handler: async function (response) {
          try {
            const verifyRes = await api.post(`/orders/${newOrderId}/verify-razorpay`, {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });

            // Success!
            clearOrder();
            navigate('/kiosk/success', {
              state: {
                order: verifyRes.data.order,
                printResults: verifyRes.data.printResults
              }
            });
          } catch (verifyError) {
            console.error("Verification Error", verifyError);
            setError('Payment successful, but verification failed. Please contact counter.');
            setLoading(false);
          }
        },
        modal: {
          ondismiss: async function () {
            // Cancel the pending order if user closes modal
            try {
              await api.post(`/orders/${newOrderId}/cancel`);
            } catch (e) { console.error(e); }
            setLoading(false);
            setOrderId(null);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response) {
        setError(response.error.description);
        setLoading(false);
        setOrderId(null);
      });
      rzp.open();

    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Failed to initiate payment.');
      setLoading(false);
    }
  };

  if (selectedProducts.length === 0) return <Loading />;

  return (
    <Layout>
      <div className={`min-h-screen ${isDark ? 'bg-slate-950 text-white' : 'bg-gray-50 text-gray-900'} p-4 md:p-8 flex items-center justify-center`}>
        <div className="w-full max-w-lg">

          {/* Header */}
          <button onClick={handleBack} className={`mb-6 flex items-center gap-2 font-medium ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}>
            <FaArrowLeft /> Back to Calendar
          </button>

          <h1 className="text-3xl font-bold mb-2">Order Summary</h1>
          <p className={`mb-8 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Review your bill before payment</p>

          {/* Bill Card */}
          <div className={`rounded-3xl shadow-2xl overflow-hidden mb-8 ${isDark ? 'bg-slate-900 border border-slate-800' : 'bg-white border border-gray-100'}`}>

            {/* Selected Items */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-800">
              <h2 className="text-xs font-bold uppercase tracking-wider opacity-60 mb-4 flex items-center gap-2">
                <FaShoppingBag /> Items ({selectedProducts.length})
              </h2>
              <div className="space-y-3">
                {selectedProducts.map(p => (
                  <div key={p.id} className="flex justify-between items-center text-sm">
                    <span>{p.quantity} x {p.name_en}</span>
                    <span className="font-medium">₹{(p.price * p.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className={`mt-4 pt-4 border-t border-dashed flex justify-between font-bold ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
                <span>Per Day Total</span>
                <span>₹{perDayTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Booking Dates */}
            <div className="p-6 bg-opacity-50 bg-gray-50 dark:bg-slate-800/50">
              <h2 className="text-xs font-bold uppercase tracking-wider opacity-60 mb-2 flex items-center gap-2">
                <FaCalendarCheck /> Booking Duration
              </h2>
              <div className="flex justify-between items-center mb-1">
                <span className="text-lg font-medium">{selectedDates.length} Days Selected</span>
              </div>
              <p className="text-xs opacity-60 truncate">
                {selectedDates.slice(0, 3).join(', ')} {selectedDates.length > 3 && `+ ${selectedDates.length - 3} more`}
              </p>
            </div>

            {/* Total */}
            <div className="p-6 bg-gradient-to-br from-orange-500 to-pink-600 text-white">
              <div className="flex justify-between items-end">
                <span className="text-sm font-medium opacity-90">Grand Total to Pay</span>
                <span className="text-4xl font-black">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center gap-3">
              <FaExclamationTriangle /> {error}
            </div>
          )}

          {/* Pay Button */}
          <button
            onClick={handlePayment}
            disabled={loading}
            className={`w-full py-4 rounded-2xl font-bold text-lg shadow-xl shadow-orange-500/20 transition-all transform active:scale-[0.98]
                            ${loading
                ? 'bg-gray-700 text-gray-400 cursor-wait'
                : 'bg-white text-orange-600 hover:bg-gray-50'
              }`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></span>
                Processing...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <FaShieldAlt /> Pay with UPI / Card
              </span>
            )}
          </button>

          <p className="text-center text-xs mt-6 opacity-40 flex items-center justify-center gap-1">
            <FaShieldAlt /> Secure Payment Gateway by Razorpay
          </p>

        </div>
      </div>
    </Layout>
  );
};

export default Payment;
