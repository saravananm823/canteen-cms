import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useOrder } from '../../context/OrderContext.jsx';
import Layout from '../../components/Layout.jsx';
import successGif from '../../assets/success.gif';
import { useTheme } from '../../context/ThemeContext.jsx';
import { FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';

const Success = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { resetOrder } = useOrder();
  const { order, printResults, printWarning } = location.state || {};
  const { isDark } = useTheme();
  const [countDown, setCountDown] = useState(3);

  const handleReturn = () => {
    resetOrder();
    navigate('/kiosk/products');
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCountDown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleReturn();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <Layout>
      <div className={`min-h-screen flex items-center justify-center p-4 sm:p-6 md:p-8 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-gray-900'}`}>
        <div className={`rounded-2xl shadow-2xl p-6 sm:p-8 md:p-12 max-w-2xl w-full text-center border ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white'}`}>
          <img src={successGif} alt="Success" className="h-24 sm:h-32 mx-auto mb-4 sm:mb-6" />
          <h1 className={`text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4 ${printWarning ? 'text-yellow-400' : 'text-emerald-300'}`}>
            {printWarning ? 'Payment Successful!' : 'Order Successful!'}
          </h1>

          {printWarning && (
            <div className={`mb-4 sm:mb-6 p-3 sm:p-4 rounded-lg ${isDark ? 'bg-primary/10 border border-primary/40 text-primary-light' : 'bg-primary/10 border border-primary/20 text-yellow-800'}`}>
              <div className="flex items-center gap-3">
                <FaCheckCircle className={`text-xl sm:text-2xl ${isDark ? 'text-primary' : 'text-primary-dark'}`} />
                <div>
                  <h2 className={`text-lg sm:text-xl font-bold ${isDark ? 'text-white' : 'text-black'}`}>
                    Order Successful
                  </h2>
                </div>
              </div>
              <p className={`text-sm sm:text-base mt-2 ${isDark ? 'text-primary/80' : 'text-yellow-900'}`}>
                {printResults?.status === 'success'
                  ? 'Your receipt has been printed.'
                  : printWarning
                    ? 'Payment successful, but receipt printing failed.'
                    : 'Thank you for your order!'}
              </p>
            </div>
          )}

          {/* Print Status */}
          {printWarning && (
            <div className="mb-6 p-4 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-200 text-sm">
              <p className="font-bold flex items-center gap-2">
                <FaExclamationTriangle /> Printer Error
              </p>
              <p className="mt-1 opacity-80">
                Please contact the counter with Order ID: #{order?.id}
              </p>
            </div>
          )}

          {/* Order Details Preview */}
          <div className={`mb-8 text-left rounded-xl p-4 sm:p-6 border ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-gray-50 border-gray-200'}`}>
            <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-200 dark:border-slate-800">
              <span className="text-xs sm:text-sm uppercase tracking-wider opacity-60">Amount Paid</span>
              <span className={`text-xl sm:text-2xl font-black ${isDark ? 'text-white' : 'text-black'}`}>
                ₹{parseFloat(order?.total_amount || 0).toFixed(2)}
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="opacity-60">Order ID</span>
                <span className="font-mono font-bold">#{order?.id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="opacity-60">Payment Mode</span>
                <span className="font-bold">{order?.payment_mode}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="opacity-60">Date</span>
                <span className="font-bold">{new Date().toLocaleDateString('en-IN')}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-slate-800 text-center">
              <p className={`text-sm sm:text-base mt-2 font-semibold ${isDark ? 'text-primary-light' : 'text-primary-dark/80'}`}>
                {order?.payment_mode === 'UPI' ? 'Payment Verified Successfully' : 'Order Placed Successfully'}
              </p>
            </div>
          </div>

          {/* Home Button */}
          <button
            onClick={handleReturn}
            className={`w-full sm:w-auto px-8 sm:px-12 py-3 sm:py-4 text-base sm:text-lg md:text-xl font-semibold rounded-lg transition-colors ${isDark ? 'bg-gradient-to-r from-primary to-primary-light text-slate-950 hover:shadow-primary/20' : 'bg-gradient-to-r from-primary to-primary-light text-slate-900 hover:shadow-primary/20'
              }`}
          >
            Back to Home ({countDown}s)
          </button>
        </div>
      </div>
    </Layout>
  );
};

export default Success;

