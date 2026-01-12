import { useState, useEffect } from 'react';
import api from '../config/api.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { FaClock, FaShoppingBag, FaUser, FaCheckCircle, FaSpinner } from 'react-icons/fa';

const RecentOrders = ({ filters }) => {
    const { isDark } = useTheme();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(Date.now());

    // 🔹 ONLY DUMMY ORDERS REMOVED

    useEffect(() => {
        // Update current time every second to trigger re-renders for timer logic
        const timerInterval = setInterval(() => setCurrentTime(Date.now()), 1000);

        const fetchRecentOrders = async () => {
            try {
                if (orders.length === 0) setLoading(true); // Only show spinner on initial load/empty

                const params = new URLSearchParams();
                params.append('limit', 5);
                params.append('page', 1);

                if (filters) {
                    if (filters.start_date) params.append('start_date', filters.start_date);
                    if (filters.end_date) params.append('end_date', filters.end_date);
                    if (filters.unit_id) params.append('unit_id', filters.unit_id);
                    if (filters.payment_mode) params.append('payment_mode', filters.payment_mode);
                }

                const response = await api.get(`/logs?${params.toString()}`);
                const logs = (response.data.logs || []).slice(0, 5); // Enforce limit on frontend

                if (logs.length > 0) {
                    const mappedOrders = logs.map(log => ({
                        id: log.id,
                        unit_name: log.unit?.name || 'Unknown Unit',
                        items_summary: `Order #${log.order_id || log.id}`,
                        amount: parseFloat(log.amount || 0),
                        status: log.payment_status === 'PAID' ? 'Paid' : (log.payment_status === 'PENDING' ? 'Pending' : 'Failed'),
                        payment_mode: log.payment_mode || 'N/A',
                        time: new Date(log.created_at || log.bill_date).toLocaleDateString(),
                        raw_date: log.created_at || log.bill_date // Store raw date for logic
                    }));
                    setOrders(mappedOrders);
                } else {
                    setOrders([]);
                }
            } catch (error) {
                console.error('Error fetching recent orders:', error);
                // Keep existing orders on error rather than clearing, to prevent flashing
                if (orders.length === 0) setOrders([]);
            } finally {
                setLoading(false);
            }
        };

        fetchRecentOrders();
        // Poll every 30 seconds
        const pollInterval = setInterval(fetchRecentOrders, 30000);

        return () => {
            clearInterval(timerInterval);
            clearInterval(pollInterval);
        };
    }, [filters]);

    const displayOrders = orders;

    // Helper to check if order should be disabled
    const isOrderDisabled = (order) => {
        if (order.status !== 'Paid' && order.status !== 'Completed') return false;

        const orderTime = new Date(order.raw_date).getTime();
        const timeDiff = currentTime - orderTime;
        // Disable for 3 minutes (180000 ms) after payment
        return timeDiff < 180000;
    };

    return (
        <div className={`rounded-3xl border h-full flex flex-col ${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-gray-200"
            }`}>
            <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
                <div>
                    <h2 className="text-xl font-bold">Recent Orders</h2>
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                        Latest transaction updates
                    </p>
                </div>
                {loading && <FaSpinner className="animate-spin text-primary" />}
            </div>

            <div className="flex-1 overflow-auto p-4 space-y-3">
                {displayOrders.map((order) => {
                    const disabled = isOrderDisabled(order);

                    return (
                        <div
                            key={order.id}
                            className={`group p-4 rounded-2xl border transition-all hover:shadow-md ${isDark
                                ? "bg-slate-800/40 border-slate-700 hover:bg-slate-800 hover:border-slate-600"
                                : "bg-gray-50 border-gray-100 hover:bg-white hover:border-gray-200"
                                } ${disabled ? 'opacity-50 cursor-not-allowed pointer-events-none grayscale' : ''}`}
                        >
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                    <div className={`p-2 rounded-full ${isDark ? "bg-slate-700 text-primary" : "bg-primary/20 text-yellow-700"
                                        }`}>
                                        <FaShoppingBag size={12} />
                                    </div>
                                    <div>
                                        <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{order.items_summary}</p>
                                        <div className={`flex items-center gap-2 text-xs ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                                            <div className="flex items-center gap-1">
                                                <FaUser size={10} />
                                                <span>{order.unit_name}</span>
                                            </div>
                                            <span className="opacity-30">•</span>
                                            <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider ${isDark ? 'bg-slate-700 text-slate-300' : 'bg-gray-200 text-gray-600'
                                                }`}>
                                                {order.payment_mode}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className={`font-bold ${isDark ? "text-white" : "text-gray-900"}`}>
                                        ₹{order.amount.toFixed(2)}
                                    </p>
                                </div>
                            </div>

                            <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-200 dark:border-slate-700">
                                <div className={`flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full ${order.status === 'Paid' || order.status === 'Completed'
                                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                    : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                                    }`}>
                                    <FaCheckCircle size={10} />
                                    {order.status}
                                </div>
                                <div className={`flex items-center gap-1 text-xs ${isDark ? 'text-gray-400' : 'text-slate-500'}`}>
                                    <FaClock size={10} />
                                    {order.time}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Removed Dummy Loading Block */}

            {!loading && orders.length === 0 && (
                <div className="px-6 py-8 text-center text-sm text-gray-400 bg-gray-50 dark:bg-slate-800/50 rounded-b-3xl">
                    No orders found matching the selected filters.
                </div>
            )}
        </div>
    );
};

export default RecentOrders;