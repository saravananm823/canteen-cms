import { useState, useEffect, useCallback, useMemo } from "react";
import { useTheme } from "../../context/ThemeContext.jsx";
import api from "../../config/api.js";
import Layout from "../../components/Layout.jsx";
import AdminNavbar from "../../components/AdminNavbar.jsx";
import Loading from "../../components/Loading.jsx";

const Dashboard = () => {
  const { isDark } = useTheme();

  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [units, setUnits] = useState([]);
  const [dailyRevenue, setDailyRevenue] = useState([]);
  const [productAmounts, setProductAmounts] = useState([]);

  /* ================= FILTER STATE ================= */
  const toLocalDateString = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [filters, setFilters] = useState({
    start_date: toLocalDateString(new Date(new Date().setDate(1))),
    end_date: toLocalDateString(new Date()),
    unit_id: '',
    payment_mode: ''
  });

  /* ================= DASHBOARD STATS STATE ================= */
  const [stats, setStats] = useState({
    totalBills: 0,
    totalRevenue: 0,
    cashCount: 0,
    upiCount: 0,
    freeCount: 0,
    guestCount: 0,
  });



  /* ================= FETCH UNITS ================= */
  const fetchUnits = useCallback(async () => {
    try {
      const response = await api.get('/units');
      setUnits(response.data || []);
    } catch (error) {
      console.error('Fetch units error:', error);
    }
  }, []);

  useEffect(() => {
    fetchUnits();
    const fetchProducts = async () => {
      try {
        const response = await api.get('/products');
        setAllProducts(response.data.products || response.data || []);
      } catch (error) {
        console.error('Fetch products error:', error);
      }
    };
    fetchProducts();
  }, [fetchUnits]);

  /* ================= FETCH DASHBOARD DATA ================= */
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      if (filters.unit_id) params.append('unit_id', filters.unit_id);
      if (filters.payment_mode) params.append('payment_mode', filters.payment_mode);

      const response = await api.get(`/dashboard/summary?${params.toString()}`);

      const {
        products: productSummary,
        dailySeries,
        overall,
        modes
      } = response.data;

      setProductAmounts(productSummary || []);
      setDailyRevenue(dailySeries || []);

      setStats({
        totalBills: overall?.count || 0,
        totalRevenue: overall?.total || 0,
        cashCount: modes?.CASH?.total || 0,
        upiCount: modes?.UPI?.total || 0,
        freeCount: modes?.FREE?.count || 0,
        guestCount: modes?.GUEST?.count || 0,
      });

    } catch (error) {
      console.error('Fetch dashboard data error:', error);
      setDailyRevenue([]);
      setProductAmounts([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);


  const displayRevenue = useMemo(() => {
    return [...dailyRevenue]
      .filter(d => parseFloat(d.amount || 0) > 0)
      .reverse();
  }, [dailyRevenue]);

  const { avgRevenue, maxAmount } = useMemo(() => {
    const sum = displayRevenue.reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0);
    const avg = displayRevenue.length > 0 ? sum / displayRevenue.length : 0;
    const max = Math.max(...displayRevenue.map(d => parseFloat(d.amount || 0)), 0);
    return { avgRevenue: avg, maxAmount: max };
  }, [displayRevenue]);

  /* ================= METRIC CARD ================= */
  const MetricCard = ({ label, value }) => (
    <div
      className={`rounded-2xl border p-4 transition hover:shadow-sm ${isDark
        ? "bg-slate-900 border-slate-800 text-white hover:bg-slate-800/50"
        : "bg-white border-gray-100 hover:border-primary/20"
        }`}
    >
      <p className={`text-[10px] uppercase tracking-widest font-bold mb-1 ${isDark ? 'text-primary' : 'text-amber-600'}`}>
        {label}
      </p>
      <p className={`text-xl font-bold ${isDark ? 'text-slate-100' : 'text-slate-950'}`}>
        {value}
      </p>
    </div>
  );

  return (
    <Layout>
      <AdminNavbar>
        <div
          className={`min-h-screen p-4 sm:p-6 ${isDark
            ? "bg-slate-950 text-slate-100"
            : "bg-[#f8fafc] text-slate-900"
            }`}
        >
          <div className="max-w-[1600px] mx-auto space-y-6">

            {/* 1. HEADER */}
            <div>
              <h1 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Dashboard</h1>
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Overview & Analytics</p>
            </div>

            {/* 2. FILTERS SECTION (Full Width) */}
            <div
              className={`rounded-2xl border p-4 shadow-sm ${isDark
                ? "bg-slate-900/80 border-slate-800"
                : "bg-white border-gray-200/60 shadow-sm"
                }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Start Date */}
                <div>
                  <label className={`block text-[10px] uppercase font-bold mb-1.5 tracking-wider ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={filters.start_date}
                    onChange={(e) =>
                      setFilters({ ...filters, start_date: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-sm transition-all outline-none ${isDark
                      ? "bg-slate-950 border-slate-700 text-slate-200 focus:border-primary focus:ring-1 focus:ring-primary/50"
                      : "bg-gray-50 border-gray-200 text-gray-700 focus:border-primary focus:ring-1 focus:ring-primary/50 focus:bg-white"
                      }`}
                    style={{ colorScheme: isDark ? 'dark' : 'light' }}
                  />
                </div>

                {/* End Date */}
                <div>
                  <label className={`block text-[10px] uppercase font-bold mb-1.5 tracking-wider ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                    End Date
                  </label>
                  <input
                    type="date"
                    value={filters.end_date}
                    onChange={(e) =>
                      setFilters({ ...filters, end_date: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-sm transition-all outline-none ${isDark
                      ? "bg-slate-950 border-slate-700 text-slate-200 focus:border-primary focus:ring-1 focus:ring-primary/50"
                      : "bg-gray-50 border-gray-200 text-gray-700 focus:border-primary focus:ring-1 focus:ring-primary/50 focus:bg-white"
                      }`}
                    style={{ colorScheme: isDark ? 'dark' : 'light' }}
                  />
                </div>

                {/* Unit */}
                <div>
                  <label className={`block text-[10px] uppercase font-bold mb-1.5 tracking-wider ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                    Unit
                  </label>
                  <select
                    value={filters.unit_id}
                    onChange={(e) =>
                      setFilters({ ...filters, unit_id: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-sm transition-all outline-none ${isDark
                      ? "bg-slate-950 border-slate-700 text-slate-200 focus:border-primary focus:ring-1 focus:ring-primary/50"
                      : "bg-gray-50 border-gray-200 text-gray-700 focus:border-primary focus:ring-1 focus:ring-primary/50 focus:bg-white"
                      }`}
                  >
                    <option value="">All Units</option>
                    {units.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Payment Mode */}
                <div>
                  <label className={`block text-[10px] uppercase font-bold mb-1.5 tracking-wider ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                    Payment Mode
                  </label>
                  <select
                    value={filters.payment_mode}
                    onChange={(e) =>
                      setFilters({ ...filters, payment_mode: e.target.value })
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-sm transition-all outline-none ${isDark
                      ? "bg-slate-950 border-slate-700 text-slate-200 focus:border-primary focus:ring-1 focus:ring-primary/50"
                      : "bg-gray-50 border-gray-200 text-gray-700 focus:border-primary focus:ring-1 focus:ring-primary/50 focus:bg-white"
                      }`}
                  >
                    <option value="">All Modes</option>
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="FREE">Free</option>
                    <option value="GUEST">Guest</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 3. METRICS ROW */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <MetricCard label="Total Bills" value={stats.totalBills} />
              <MetricCard
                label="Total Revenue"
                value={`₹${stats.totalRevenue.toFixed(0)}`}
              />
              <MetricCard label="Cash Amount" value={`₹${stats.cashCount.toFixed(0)}`} />
              <MetricCard label="UPI Amount" value={`₹${stats.upiCount.toFixed(0)}`} />
              <MetricCard label="Free" value={stats.freeCount} />
              <MetricCard label="Guest" value={stats.guestCount} />
            </div>

            {/* 4. DAILY REVENUE (Full Width) */}
            <div
              className={`rounded-3xl border p-6 flex flex-col ${isDark
                ? "bg-slate-900 border-slate-800"
                : "bg-white border-gray-100 shadow-sm"
                }`}
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Daily Revenue</h2>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total revenue collected per day</p>
                </div>
              </div>
              <div className="w-full min-h-[400px] overflow-hidden flex flex-col">
                {displayRevenue.length > 0 ? (
                  <div className="flex-1 overflow-auto custom-scrollbar border rounded-2xl border-gray-100 dark:border-slate-800">
                    <table className="w-full text-left border-collapse">
                      <thead className={`sticky top-0 z-10 ${isDark ? 'bg-slate-900' : 'bg-gray-50'}`}>
                        <tr>
                          <th className={`px-6 py-4 text-[10px] uppercase font-bold tracking-wider ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                            Date
                          </th>
                          <th className={`px-6 py-4 text-[10px] uppercase font-bold tracking-wider text-right ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                            Revenue
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                        {displayRevenue.map((d, index) => {
                          const amount = parseFloat(d.amount || 0);
                          const percentage = maxAmount > 0 ? (amount / maxAmount) * 100 : 0;

                          let barColor = 'bg-amber-500'; // Medium (Yellow)
                          let colorClass = isDark ? 'text-amber-400' : 'text-amber-600';

                          if (avgRevenue > 0) {
                            if (amount > avgRevenue * 1.2) {
                              barColor = 'bg-emerald-500'; // High (Green)
                              colorClass = isDark ? 'text-emerald-400' : 'text-green-600';
                            } else if (amount < avgRevenue * 0.5) {
                              barColor = 'bg-rose-500'; // Low (Red)
                              colorClass = isDark ? 'text-rose-400' : 'text-red-600';
                            }
                          }

                          return (
                            <tr key={index} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors">
                              <td className={`px-6 py-4 text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                {new Date(d.date).toLocaleDateString("en-IN", {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric'
                                })}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className={`text-sm font-bold ${colorClass}`}>
                                  ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                </div>
                                <div className="mt-2 w-full max-w-[120px] ml-auto bg-gray-100 dark:bg-slate-700/50 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className={`h-full ${barColor} transition-all duration-700 ease-out rounded-full`}
                                    style={{ width: `${percentage}%` }}
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="h-[400px] flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-100 dark:border-slate-800 rounded-2xl">
                    <p className="text-sm">No revenue data available for selected period</p>
                  </div>
                )}
              </div>
            </div>

            {/* 5. TOP PRODUCTS PERFORMANCE (Full Width) */}
            <div
              className={`rounded-3xl border p-6 ${isDark
                ? "bg-slate-900 border-slate-800"
                : "bg-white border-gray-100 shadow-sm"
                }`}
            >
              <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className={`text-xl font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Top Products</h2>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Overview of all products and their performance
                  </p>
                </div>
                <span className={`text-[10px] px-3 py-1 rounded-full font-bold ${isDark ? 'bg-amber-900/30 text-amber-400' : 'bg-amber-100 text-amber-800'}`}>
                  BY REVENUE
                </span>
              </div>

              {allProducts.length > 0 ? (
                <div className="overflow-auto custom-scrollbar border rounded-2xl border-gray-100 dark:border-slate-800 max-h-[600px]">
                  <table className="w-full text-left border-collapse">
                    <thead className={`sticky top-0 z-10 ${isDark ? 'bg-slate-900' : 'bg-gray-50'}`}>
                      <tr>
                        <th className={`px-6 py-4 text-[10px] uppercase font-bold tracking-wider w-16 ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                          #
                        </th>
                        <th className={`px-6 py-4 text-[10px] uppercase font-bold tracking-wider ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                          Product Name
                        </th>
                        <th className={`px-6 py-4 text-[10px] uppercase font-bold tracking-wider text-right ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                          Quantity Sold
                        </th>
                        <th className={`px-6 py-4 text-[10px] uppercase font-bold tracking-wider text-right ${isDark ? 'text-gray-400' : 'text-slate-600'}`}>
                          Total Revenue
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {allProducts.map(p => {
                        const sales = productAmounts.find(pa => pa.product_id === p.id) || { totalAmount: 0, totalQty: 0 };
                        return {
                          ...p,
                          totalAmount: sales.totalAmount,
                          totalQty: sales.totalQty
                        };
                      })
                        .sort((a, b) => parseFloat(b.totalAmount || 0) - parseFloat(a.totalAmount || 0))
                        .map((product, index) => (
                          <tr key={product.id || index} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className={`flex items-center justify-center w-6 h-6 rounded-lg text-[10px] font-bold shadow-sm ${index === 0 && product.totalAmount > 0 ? 'bg-gradient-to-br from-yellow-300 to-yellow-500 text-yellow-900' :
                                index === 1 && product.totalAmount > 0 ? 'bg-gradient-to-br from-gray-200 to-gray-400 text-gray-800' :
                                  index === 2 && product.totalAmount > 0 ? 'bg-gradient-to-br from-orange-200 to-orange-400 text-orange-900' :
                                    'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                }`}>
                                {index + 1}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div>
                                <p className={`text-sm font-semibold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{product.name_en}</p>
                                <p className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{product.name_ta}</p>
                              </div>
                            </td>
                            <td className={`px-6 py-4 text-sm font-bold text-right ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                              {product.totalQty || 0}
                            </td>
                            <td className={`px-6 py-4 text-sm font-bold text-right ${isDark ? 'text-primary' : 'text-amber-700'}`}>
                              ₹{parseFloat(product.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-100 dark:border-slate-800 rounded-2xl">
                  <p className="text-sm">No products found.</p>
                </div>
              )}
            </div>

          </div>
        </div>
      </AdminNavbar>
    </Layout>
  );
};

export default Dashboard;