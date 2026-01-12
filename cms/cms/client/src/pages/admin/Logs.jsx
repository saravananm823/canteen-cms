import { useState, useEffect, useCallback } from 'react';
import api from '../../config/api.js';
import Layout from '../../components/Layout.jsx';
import AdminNavbar from '../../components/AdminNavbar.jsx';
import Loading from '../../components/Loading.jsx';
import { FaEye, FaPrint, FaTrash, FaFilter, FaCalendarAlt, FaSearch, FaMoneyBillWave, FaBoxOpen } from 'react-icons/fa';
import { useTheme } from '../../context/ThemeContext.jsx';

const Logs = () => {
  const [logs, setLogs] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBill, setSelectedBill] = useState(null);

  // --- LOGIC PRESERVED START ---

  const toLocalDateString = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const defaultEndDate = new Date();
  defaultEndDate.setDate(defaultEndDate.getDate() + 30);

  const [filters, setFilters] = useState({
    start_date: toLocalDateString(new Date(new Date().setDate(1))),
    end_date: toLocalDateString(defaultEndDate),
    unit_id: '',
    payment_mode: '',
    page: 1,
    limit: 50
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1
  });
  const { isDark } = useTheme();

  const fetchUnits = useCallback(async () => {
    try {
      const response = await api.get('/units');
      setUnits(response.data);
    } catch (error) {
      console.error('Fetch units error:', error);
    }
  }, []);

  const fetchBills = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      if (filters.unit_id && filters.unit_id.trim() !== '') params.append('unit_id', filters.unit_id);
      if (filters.payment_mode && filters.payment_mode.trim() !== '') params.append('payment_mode', filters.payment_mode);
      params.append('page', filters.page);
      params.append('limit', filters.limit);

      const response = await api.get(`/logs?${params.toString()}`);

      setLogs(response.data.logs || []);
      const serverPage = response.data.page;
      setPagination({
        total: response.data.total,
        page: serverPage,
        totalPages: response.data.totalPages
      });
      if (filters.page !== serverPage) {
        setFilters(prev => ({ ...prev, page: serverPage }));
      }
    } catch (error) {
      console.error('Fetch bills error:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const handleDeleteBill = async (billId) => {
    if (!confirm('Are you sure you want to delete this bill? This action cannot be undone.')) return;

    try {
      await api.delete(`/logs/${billId}`);
      alert('Bill deleted successfully!');
      fetchBills();
    } catch (error) {
      console.error('Delete bill error:', error);
      alert(error.response?.data?.error || 'Failed to delete bill. Please try again.');
    }
  };

  const handleDeleteAll = async () => {
    const count = pagination.total;
    if (count === 0) {
      alert('No bills to delete.');
      return;
    }
    const confirmMessage = `WARNING: You are about to delete ALL ${count} bill(s) matching the current filters.\n\nThis action CANNOT be undone!\n\nAre you absolutely sure you want to proceed?`;
    if (!confirm(confirmMessage)) return;
    const doubleConfirm = confirm(`FINAL WARNING: You are about to permanently delete ${count} bill(s).\n\nPress OK to confirm, or Cancel to abort.`);
    if (!doubleConfirm) return;

    try {
      const params = new URLSearchParams();
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      if (filters.unit_id) params.append('unit_id', filters.unit_id);
      if (filters.payment_mode) params.append('payment_mode', filters.payment_mode);

      const response = await api.delete(`/logs/all?${params.toString()}`);
      alert(response.data.message || `Successfully deleted ${response.data.deletedCount} bill(s)!`);
      fetchBills();
    } catch (error) {
      console.error('Delete all bills error:', error);
      alert(error.response?.data?.error || 'Failed to delete bills. Please try again.');
    }
  };

  const handleViewBill = async (billId) => {
    try {
      const response = await api.get(`/logs/${billId}`);
      setSelectedBill(response.data);
    } catch (error) {
      console.error('Fetch bill details error:', error);
      alert('Failed to load bill details.');
    }
  };

  const handleRetryPrint = async (orderId, billId) => {
    if (!confirm('Retry printing this bill?')) return;
    try {
      await api.post(`/orders/${orderId}/bills/${billId}/print`);
      alert('Print command sent successfully!');
      fetchBills();
    } catch (error) {
      console.error('Retry print error:', error);
      alert(error.response?.data?.error || 'Print failed. Please check printer connection.');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'Not printed';
    return new Date(dateString).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' });
  };

  // --- LOGIC PRESERVED END ---

  // --- STYLING HELPERS ---
  const containerClass = `min-h-screen p-4 md:p-8 transition-colors duration-300 font-sans ${isDark ? 'bg-[#0f172a] text-slate-100' : 'bg-[#f8fafc] text-slate-800'}`;
  const cardClass = `rounded-2xl border backdrop-blur-sm transition-all duration-300 ${isDark ? 'bg-slate-900/80 border-slate-700/50 shadow-xl' : 'bg-white border-slate-200/60 shadow-lg shadow-slate-200/50'}`;
  const inputClass = `w-full px-4 py-3 rounded-xl border outline-none transition-all duration-200 ${isDark ? 'bg-slate-800/50 border-slate-700 text-slate-100 focus:border-blue-500 focus:bg-slate-800' : 'bg-slate-50 border-slate-200 text-slate-700 focus:border-blue-500 focus:bg-white'}`;
  const labelClass = `block text-xs font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`;

  const getStatusColor = (status) => {
    const s = status?.toUpperCase();
    if (s === 'PAID') return isDark ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (s === 'PENDING') return isDark ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-amber-50 text-amber-700 border-amber-200';
    return isDark ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-rose-50 text-rose-700 border-rose-200';
  };

  if (loading && logs.length === 0) {
    return <Layout><Loading /></Layout>;
  }

  return (
    <Layout>
      <AdminNavbar>
        <div className={containerClass}>
          <div className="max-w-7xl mx-auto space-y-6">

            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-slide-in" style={{ animationDelay: '0ms' }}>
              <div>
                <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-indigo-600">Transactions</h1>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage and track all canteen orders</p>
              </div>

              <button
                onClick={handleDeleteAll}
                className="flex items-center justify-center gap-2 bg-rose-500 hover:bg-rose-600 text-white px-5 py-2.5 rounded-xl font-semibold shadow-lg shadow-rose-500/20 transition-all hover:scale-105 active:scale-95 text-sm"
              >
                <FaTrash size={14} />
                Delete All Matches ({pagination.total})
              </button>
            </div>

            {/* FILTERS CARD */}
            <div className={`${cardClass} p-5 animate-slide-in`} style={{ animationDelay: '100ms' }}>
              <div className="flex items-center gap-2 mb-4 pb-4 border-b border-dashed border-gray-200/20">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500"><FaFilter size={14} /></div>
                <h3 className="font-semibold text-sm uppercase tracking-wide opacity-80">Filter Controls</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="group">
                  <label className={labelClass}>From Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      value={filters.start_date}
                      onChange={(e) => setFilters({ ...filters, start_date: e.target.value, page: 1 })}
                      className={inputClass}
                      style={{ colorScheme: isDark ? 'dark' : 'light' }}
                    />
                    <FaCalendarAlt className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  </div>
                </div>

                <div className="group">
                  <label className={labelClass}>To Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      value={filters.end_date}
                      onChange={(e) => setFilters({ ...filters, end_date: e.target.value, page: 1 })}
                      className={inputClass}
                      style={{ colorScheme: isDark ? 'dark' : 'light' }}
                    />
                    <FaCalendarAlt className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  </div>
                </div>

                <div className="group">
                  <label className={labelClass}>Canteen Unit</label>
                  <div className="relative">
                    <select
                      value={filters.unit_id}
                      onChange={(e) => setFilters({ ...filters, unit_id: e.target.value, page: 1 })}
                      className={`${inputClass} appearance-none cursor-pointer`}
                    >
                      <option value="">All Units</option>
                      {units.map(unit => (
                        <option key={unit.id} value={unit.id}>{unit.name}</option>
                      ))}
                    </select>
                    <FaBoxOpen className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  </div>
                </div>

                <div className="group">
                  <label className={labelClass}>Payment Mode</label>
                  <div className="relative">
                    <select
                      value={filters.payment_mode}
                      onChange={(e) => setFilters({ ...filters, payment_mode: e.target.value, page: 1 })}
                      className={`${inputClass} appearance-none cursor-pointer`}
                    >
                      <option value="">All Modes</option>
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="FREE">Free / Staff</option>
                      <option value="GUEST">Guest</option>
                    </select>
                    <FaMoneyBillWave className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  </div>
                </div>
              </div>
            </div>

            {/* TABLE SECTION */}
            <div className={`${cardClass} overflow-hidden animate-slide-in`} style={{ animationDelay: '200ms' }}>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b border-gray-200/10 text-xs font-bold uppercase tracking-wider ${isDark ? 'bg-slate-800/50 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                      <th className="p-5">Details</th>
                      <th className="p-5">Date</th>
                      <th className="p-5">Unit</th>
                      <th className="p-5 text-right">Amount</th>
                      <th className="p-5">Mode</th>
                      <th className="p-5">Status</th>
                      <th className="p-5">Print Info</th>
                      <th className="p-5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                    {logs.map((log, index) => (
                      <tr
                        key={log.id}
                        className={`group transition-all hover:bg-opacity-50 ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'}`}
                        style={{ animation: `fadeIn 0.3s ease-out forwards ${index * 30}ms`, opacity: 0 }}
                      >
                        <td className="p-5 text-sm font-mono opacity-60">#{String(log.order_id || log.id).slice(0, 8)}</td>
                        <td className="p-5 text-sm font-medium">{formatDate(log.bill_date)}</td>
                        <td className="p-5 text-sm opacity-80">{log.unit?.name || '—'}</td>
                        <td className={`p-5 text-right font-mono font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                          ₹{parseFloat(log.line_total ?? log.amount ?? 0).toFixed(2)}
                        </td>
                        <td className="p-5">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wide ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                            {log.payment_mode || 'N/A'}
                          </span>
                        </td>
                        <td className="p-5">
                          <span className={`border px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${getStatusColor(log.payment_status)}`}>
                            {log.payment_status || 'N/A'}
                          </span>
                        </td>
                        <td className="p-5 text-xs">
                          {log.is_printed ? (
                            <span className="text-emerald-500 font-medium flex items-center gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              {formatDateTime(log.printed_at)}
                            </span>
                          ) : (
                            <span className="text-rose-400 opacity-80">Not Printed</span>
                          )}
                        </td>
                        <td className="p-5">
                          <div className="flex items-center justify-center gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleViewBill(log.id)} className="p-2 rounded-lg hover:bg-blue-500 hover:text-white transition-colors text-blue-500" title="View Details">
                              <FaEye size={16} />
                            </button>
                            {!log.is_printed && log.payment_mode !== 'GUEST' && (
                              <button onClick={() => handleRetryPrint(log.order_id, log.id)} className="p-2 rounded-lg hover:bg-emerald-500 hover:text-white transition-colors text-emerald-500" title="Print Bill">
                                <FaPrint size={16} />
                              </button>
                            )}
                            <button onClick={() => handleDeleteBill(log.id)} className="p-2 rounded-lg hover:bg-rose-500 hover:text-white transition-colors text-rose-500" title="Delete Bill">
                              <FaTrash size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden">
                {logs.map((log, index) => (
                  <div
                    key={log.id}
                    className={`p-4 border-b last:border-0 transition-colors ${isDark ? 'border-slate-800 hover:bg-slate-800/30' : 'border-slate-100 hover:bg-slate-50'}`}
                    style={{ animation: `slideUp 0.4s ease-out forwards ${index * 50}ms`, opacity: 0 }}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className={`block text-xs font-bold uppercase tracking-wider mb-1 opacity-60`}>#{String(log.order_id || log.id).slice(0, 8)}</span>
                        <h4 className="font-semibold text-lg">{log.unit?.name}</h4>
                      </div>
                      <div className="text-right">
                        <div className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>₹{parseFloat(log.amount).toFixed(2)}</div>
                        <span className="text-xs opacity-60">{formatDate(log.bill_date)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-4">
                      <div className="flex gap-2">
                        <span className={`px-2 py-1 rounded text-xs font-bold bg-opacity-20 ${getStatusColor(log.payment_status)}`}>
                          {log.payment_status}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-bold ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                          {log.payment_mode}
                        </span>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => handleViewBill(log.id)} className="p-2 bg-blue-500/10 text-blue-500 rounded-lg"><FaEye /></button>
                        <button onClick={() => handleDeleteBill(log.id)} className="p-2 bg-rose-500/10 text-rose-500 rounded-lg"><FaTrash /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Empty State */}
              {logs.length === 0 && (
                <div className="p-12 text-center opacity-60">
                  <FaSearch className="mx-auto mb-4 text-4xl opacity-50" />
                  <p>No transactions found matching your filters.</p>
                </div>
              )}
            </div>

            {/* PAGINATION */}
            {pagination.totalPages > 1 && (
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-2 animate-slide-in" style={{ animationDelay: '300ms' }}>
                <div className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Showing page <span className={isDark ? 'text-white' : 'text-slate-900'}>{pagination.page}</span> of {pagination.totalPages}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setFilters({ ...filters, page: Math.max(1, pagination.page - 1) })}
                    disabled={pagination.page <= 1}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${isDark ? 'bg-slate-800 hover:bg-slate-700' : 'bg-white hover:bg-slate-100 border border-slate-200'}`}
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setFilters({ ...filters, page: Math.min(pagination.totalPages, pagination.page + 1) })}
                    disabled={pagination.page >= pagination.totalPages}
                    className={`px-4 py-2 rounded-xl text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${isDark ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                  >
                    Next Page
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      </AdminNavbar>

      {/* VIEW BILL MODAL */}
      {selectedBill && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl relative animate-scale-up ${isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900'}`}
          >
            {/* Modal Header */}
            <div className={`p-6 border-b flex justify-between items-center sticky top-0 z-10 ${isDark ? 'border-slate-800 bg-slate-900/95' : 'border-slate-100 bg-white/95'} backdrop-blur-md`}>
              <div>
                <h2 className="text-xl font-bold">Transaction Details</h2>
                <div className="flex gap-2 text-sm opacity-60">
                  <span>ID: #{selectedBill.order_id || selectedBill.id}</span>
                  {selectedBill.booking_range && (
                    <>
                      <span>•</span>
                      <span className="font-semibold text-blue-500">Booking: {selectedBill.booking_range}</span>
                    </>
                  )}
                </div>
              </div>
              <button onClick={() => setSelectedBill(null)} className="p-2 hover:bg-slate-500/10 rounded-full transition-colors font-bold text-xl">✕</button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className={`p-3 rounded-xl ${isDark ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                  <div className="text-xs opacity-60 uppercase font-bold mb-1">Payment Date</div>
                  {/* Display Payment Date (Bill Date from backend is now Order Created At) */}
                  <div className="font-semibold text-lg">{selectedBill.bill_date ? formatDateTime(selectedBill.bill_date) : 'N/A'}</div>
                </div>
                <div className={`p-3 rounded-xl ${isDark ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                  <div className="text-xs opacity-60 uppercase font-bold mb-1">Total Amount</div>
                  <div className="font-semibold text-lg text-emerald-500">₹{parseFloat(selectedBill.amount).toFixed(2)}</div>
                </div>
                <div className={`p-3 rounded-xl ${isDark ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                  <div className="text-xs opacity-60 uppercase font-bold mb-1">Mode</div>
                  <div className="font-semibold text-lg">{selectedBill.payment_mode || selectedBill.order?.payment_mode}</div>
                </div>
              </div>

              {/* Items Table in Modal - Grouped by Booking Date */}
              <div>
                <h3 className="font-bold mb-3 text-sm uppercase opacity-80 tracking-wider">Order Items</h3>

                {/* Check if we have date groups (New API) or flat items (Old/Fallback) */}
                {selectedBill.items_by_date ? (
                  <div className="space-y-6">
                    {selectedBill.items_by_date.map((group, index) => (
                      <div key={index} className={`rounded-xl overflow-hidden border ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                        <div className={`px-4 py-2 font-bold text-sm flex items-center justify-between ${isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
                          <span>📅 For {formatDate(group.booking_date)}</span>
                          <span className="text-xs opacity-60 uppercase font-normal tracking-wider">Consumption Date</span>
                        </div>
                        <table className="w-full text-sm text-left">
                          <thead className={`${isDark ? 'bg-slate-800/50' : 'bg-slate-50'} text-xs uppercase opacity-70`}>
                            <tr>
                              <th className="p-3">Item</th>
                              <th className="p-3 text-center">Qty</th>
                              <th className="p-3 text-right">Price</th>
                              <th className="p-3 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200/10">
                            {group.items?.map((item, i) => (
                              <tr key={i}>
                                <td className="p-3 font-medium">
                                  <div className="text-base">{item.product_name}</div>
                                  {item.product_name_ta && <div className="text-xs opacity-60">{item.product_name_ta}</div>}
                                </td>
                                <td className="p-3 text-center opacity-80">x{item.quantity}</td>
                                <td className="p-3 text-right opacity-80">₹{parseFloat(item.unit_price).toFixed(2)}</td>
                                <td className="p-3 text-right font-bold">₹{parseFloat(item.total_price).toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                ) : (
                  // Fallback for old structure (flat items)
                  <div className={`rounded-xl overflow-hidden border ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                    <table className="w-full text-sm text-left">
                      <thead className={isDark ? 'bg-slate-800' : 'bg-slate-100'}>
                        <tr>
                          <th className="p-3">Item</th>
                          <th className="p-3 text-center">Qty</th>
                          <th className="p-3 text-right">Price</th>
                          <th className="p-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200/10">
                        {selectedBill.items?.map((item) => (
                          <tr key={item.id}>
                            <td className="p-3 font-medium">
                              <div className="text-base">{item.product?.name_en || item.product_name}</div>
                              <div className="text-xs opacity-60">{item.product?.name_ta || item.product_name_ta}</div>
                            </td>
                            <td className="p-3 text-center opacity-80">x{item.quantity}</td>
                            <td className="p-3 text-right opacity-80">₹{parseFloat(item.unit_price).toFixed(2)}</td>
                            <td className="p-3 text-right font-bold">₹{parseFloat(item.total_price).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className={`p-6 border-t flex justify-end gap-3 ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'}`}>
              <button onClick={() => setSelectedBill(null)} className="px-5 py-2.5 rounded-xl font-semibold hover:bg-slate-500/10 transition-colors">Close</button>
              {!selectedBill.is_printed && (
                <button onClick={() => handleRetryPrint(selectedBill.order_id, selectedBill.id)} className="px-5 py-2.5 rounded-xl font-semibold bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20 transition-all">Print Receipt</button>
              )}
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes slideIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes slideUp {
            from { opacity: 0; transform: translateY(15px); }
            to { opacity: 1; transform: translateY(0); }
          }
           @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes scaleUp {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
          }
          .animate-slide-in { animation: slideIn 0.5s ease-out forwards; opacity: 0; }
          .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; }
          .animate-scale-up { animation: scaleUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        `
      }} />
    </Layout>
  );
};

export default Logs;
