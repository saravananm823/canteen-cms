import { useState, useEffect, useCallback } from 'react';
import api from '../../config/api.js';
import Layout from '../../components/Layout.jsx';
import AdminNavbar from '../../components/AdminNavbar.jsx';
import Loading from '../../components/Loading.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { FaUtensils, FaClock, FaCheckCircle, FaFire, FaSyncAlt, FaCalendarAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { RiFileList3Line } from 'react-icons/ri';

const KitchenOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const { isDark } = useTheme();
    const { user } = useAuth();

    // UI Helper: Get color based on category
    const getCategoryColor = (category) => {
        const colors = {
            'Breakfast': 'from-amber-400 to-orange-500',
            'Lunch': 'from-emerald-400 to-teal-500',
            'Dinner': 'from-indigo-400 to-purple-500',
            'Drinks': 'from-sky-400 to-blue-500',
            'Snacks': 'from-pink-400 to-rose-500',
        };
        return colors[category] || 'from-slate-400 to-slate-500';
    };

    // UI Helper: Get emoji based on food name
    const getFoodEmoji = (name = '') => {
        const n = name.toLowerCase();
        if (n.includes('meal')) return '🍚';
        if (n.includes('tea')) return '🫖';
        if (n.includes('coffee')) return '☕';
        if (n.includes('dosa')) return '🥞';
        if (n.includes('idli')) return '⚪';
        if (n.includes('vada')) return '🍩';
        if (n.includes('rice')) return '🍚';
        if (n.includes('biryani')) return '🍗';
        if (n.includes('juice')) return '🥤';
        return '🍲';
    };

    // UI Helper: Count Up Animation Component
    const CountUp = ({ end }) => {
        const [count, setCount] = useState(0);
        useEffect(() => {
            let start = 0;
            const duration = 800;
            const increment = Math.ceil(end / (duration / 16)) || 1;
            const timer = setInterval(() => {
                start += increment;
                if (start >= end) {
                    setCount(end);
                    clearInterval(timer);
                } else {
                    setCount(start);
                }
            }, 16);
            return () => clearInterval(timer);
        }, [end]);
        return <span>{count}</span>;
    };

    const fetchActiveOrders = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            // Fetching unpaid or pending orders specifically for the kitchen
            const res = await api.get('/logs'); // Reusing logs for now or specialized endpoint
            const activeOrders = Array.isArray(res.data)
                ? res.data.filter(order => order.payment_status === 'PAID') // Only show paid orders to kitchen
                : [];
            setOrders(activeOrders);
        } catch (err) {
            console.error('Fetch kitchen orders error:', err);
            setError('Failed to load active orders');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchActiveOrders();
        const interval = setInterval(fetchActiveOrders, 10000); // More frequent refresh for kitchen
        return () => clearInterval(interval);
    }, [fetchActiveOrders]);

    // Aggregate Data logic (UI transformation)
    const getAggregatedData = () => {
        const aggregated = {};
        orders.forEach(order => {
            const date = new Date(order.createdAt).toISOString().split('T')[0];
            if (!aggregated[date]) aggregated[date] = {};

            order.dayBills?.forEach(bill => {
                bill.items?.forEach(item => {
                    const productName = item.product?.name_en || 'Unknown';
                    if (!aggregated[date][productName]) {
                        aggregated[date][productName] = {
                            name: productName,
                            quantity: 0,
                            category: item.product?.category || 'General',
                        };
                    }
                    aggregated[date][productName].quantity += item.quantity;
                });
            });
        });
        return aggregated;
    };

    const aggregatedData = getAggregatedData();
    const currentDayItems = Object.values(aggregatedData[selectedDate] || {});
    const totalOrdersCount = orders.filter(o => new Date(o.createdAt).toISOString().split('T')[0] === selectedDate).length;

    if (loading && orders.length === 0) {
        return (
            <Layout showThemeToggle={false}>
                <Loading />
            </Layout>
        );
    }

    return (
        <Layout showThemeToggle={false}>
            <AdminNavbar>
                <div className={`min-h-screen p-6 transition-all ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
                    <div className="max-w-7xl mx-auto">

                        {/* KITCHEN HEADER */}
                        <div className="flex justify-between items-center mb-8 bg-gradient-to-r from-orange-500 to-amber-500 p-6 rounded-2xl text-slate-900 shadow-lg">
                            <div className="flex items-center gap-4">
                                <div className="bg-white/20 p-3 rounded-xl border border-white/30">
                                    <FaUtensils size={32} />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-black uppercase tracking-tight">Kitchen Console</h1>
                                    <p className="text-sm font-bold opacity-80 uppercase tracking-widest">Live Order Stream • {user?.unit?.name || 'Central Kitchen'}</p>
                                </div>
                            </div>
                            <button
                                onClick={fetchActiveOrders}
                                className="bg-white/20 hover:bg-white/40 p-3 rounded-full transition-all"
                            >
                                <FaSyncAlt className={loading ? 'animate-spin' : ''} />
                            </button>
                        </div>

                        {/* DATE SELECTION & QUICK STATS */}
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                            <div className={`flex items-center gap-3 p-2 rounded-2xl ${isDark ? 'bg-slate-800' : 'bg-white shadow-sm'} border ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                                <button
                                    onClick={() => {
                                        const d = new Date(selectedDate);
                                        d.setDate(d.getDate() - 1);
                                        setSelectedDate(d.toISOString().split('T')[0]);
                                    }}
                                    className="p-2 hover:bg-slate-500/10 rounded-xl transition-colors"
                                >
                                    <FaChevronLeft />
                                </button>
                                <div className="flex items-center gap-2 px-4 py-1">
                                    <FaCalendarAlt className="text-[#fac639]" />
                                    <span className="font-black text-lg">
                                        {selectedDate === new Date().toISOString().split('T')[0] ? 'TODAY' : selectedDate}
                                    </span>
                                </div>
                                <button
                                    onClick={() => {
                                        const d = new Date(selectedDate);
                                        d.setDate(d.getDate() + 1);
                                        setSelectedDate(d.toISOString().split('T')[0]);
                                    }}
                                    className="p-2 hover:bg-slate-500/10 rounded-xl transition-colors"
                                >
                                    <FaChevronRight />
                                </button>
                            </div>

                            <div className="flex gap-4">
                                <div className={`px-6 py-3 rounded-2xl ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'} border border-emerald-500/20 flex flex-col items-center`}>
                                    <span className="text-[10px] font-black uppercase tracking-widest opacity-70">Total Orders</span>
                                    <span className="text-2xl font-black">{totalOrdersCount}</span>
                                </div>
                                <div className={`px-6 py-3 rounded-2xl ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-600'} border border-amber-500/20 flex flex-col items-center`}>
                                    <span className="text-[10px] font-black uppercase tracking-widest opacity-70">Items to Prep</span>
                                    <span className="text-2xl font-black">{currentDayItems.reduce((acc, curr) => acc + curr.quantity, 0)}</span>
                                </div>
                            </div>
                        </div>

                        {/* KITCHEN PREP BOARD GRID */}
                        {currentDayItems.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-32 opacity-50 bg-slate-500/5 rounded-3xl border-2 border-dashed border-slate-500/20">
                                <RiFileList3Line size={64} className="mb-4 text-[#fac639]" />
                                <h2 className="text-xl font-bold italic">No orders for this date...</h2>
                                <p className="text-sm">New orders will appear here automatically.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                {currentDayItems.map((item, idx) => (
                                    <div
                                        key={idx}
                                        className={`group relative overflow-hidden rounded-3xl p-6 transition-all duration-500 hover:scale-[1.03] card-animate`}
                                        style={{ animationDelay: `${idx * 50}ms`, animationFillMode: 'both' }}
                                    >
                                        {/* Background Styling */}
                                        <div className={`absolute inset-0 bg-gradient-to-br ${getCategoryColor(item.category)} opacity-10 group-hover:opacity-20 transition-opacity`}></div>
                                        <div className={`absolute -right-4 -bottom-4 text-8xl opacity-10 grayscale group-hover:grayscale-0 group-hover:opacity-20 transition-all duration-700 rotate-12 group-hover:rotate-0`}>
                                            {getFoodEmoji(item.name)}
                                        </div>

                                        <div className="relative z-10 flex flex-col h-full justify-between gap-6">
                                            <div className="flex justify-between items-start">
                                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${isDark ? 'bg-white/10' : 'bg-slate-900/5'}`}>
                                                    {item.category}
                                                </span>
                                                <span className="text-3xl">{getFoodEmoji(item.name)}</span>
                                            </div>

                                            <div>
                                                <h3 className="text-xl font-black leading-tight mb-1 group-hover:text-[#fac639] transition-colors">
                                                    {item.name}
                                                </h3>
                                                <div className="flex items-baseline gap-2">
                                                    <span className="text-5xl font-black tracking-tighter">
                                                        <CountUp end={item.quantity} />
                                                    </span>
                                                    <span className="text-sm font-bold opacity-60 uppercase tracking-widest">
                                                        {item.category === 'Drinks' ? 'Units' : 'Plates'}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className={`mt-auto pt-4 border-t ${isDark ? 'border-white/5' : 'border-slate-900/5'} flex justify-between items-center`}>
                                                <div className="flex items-center gap-1.5 text-xs font-bold opacity-50">
                                                    <FaFire className="text-orange-500" />
                                                    Active Prep
                                                </div>
                                                <div className="h-2 w-16 bg-slate-500/20 rounded-full overflow-hidden">
                                                    <div className="h-full bg-[#fac639] w-2/3 animate-pulse"></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                    </div>
                </div>
            </AdminNavbar>
        </Layout>
    );
};

export default KitchenOrders;
