import { useState, useEffect, useCallback } from 'react';
import api from '../../config/api.js';
import Layout from '../../components/Layout.jsx';
import AdminNavbar from '../../components/AdminNavbar.jsx';
import Loading from '../../components/Loading.jsx';
import { FaEdit, FaTrash, FaPlus, FaPrint, FaBuilding, FaSearch } from 'react-icons/fa';

import { useTheme } from '../../context/ThemeContext.jsx';
import '../admin/user.css';

const Units = () => {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    printer_ip: '',
    printer_port: 9100,
    is_active: true
  });
  const [testPrintLoading, setTestPrintLoading] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { isDark } = useTheme();

  // Helper class strings for compact overrides against global kiosk styles
  const compactInput = "!text-sm !px-3 !py-2 !h-auto !min-h-[40px] !text-base !min-w-0";
  const compactButton = "!text-sm !px-4 !py-2 !h-auto !min-h-[36px] !min-w-0";
  const compactIconBtn = "!text-xs !p-2 !h-auto !min-h-[32px] !min-w-[32px]";

  const fetchUnits = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/units');
      if (response.data && Array.isArray(response.data)) {
        setUnits(response.data);
      } else {
        console.error('Expected array of units, received:', response.data);
        setUnits([]);
      }
    } catch (error) {
      console.error('Fetch units error:', error);
      setUnits([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  const handleOpenModal = (unit = null) => {
    if (unit) {
      setEditingUnit(unit);
      setFormData({
        name: unit.name,
        code: unit.code,
        printer_ip: unit.printer_ip,
        printer_port: unit.printer_port,
        is_active: unit.is_active
      });
    } else {
      setEditingUnit(null);
      setFormData({
        name: '',
        code: '',
        printer_ip: '',
        printer_port: 9100,
        is_active: true
      });
    }
    setShowModal(true);
  };


  const handleCloseModal = () => {
    setShowModal(false);
    setEditingUnit(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingUnit) {
        await api.put(`/units/${editingUnit.id}`, formData);
      } else {
        await api.post('/units', formData);
      }
      handleCloseModal();
      fetchUnits();
    } catch (error) {
      console.error('Save unit error:', error);
      window.alert('Failed to save unit.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('WARNING: Deleting this unit will PERMANENTLY remove all associated Branch data, including:\n- Order History & Bills\n- Products assigned to this branch\n- Kiosk user accounts linked to this branch\n\nAre you sure you want to proceed? This cannot be undone.')) return;
    try {
      const response = await api.delete(`/units/${id}`);
      if (response.data.success) {
        window.alert(response.data.message || 'Unit deleted successfully.');
        fetchUnits();
      }
    } catch (error) {
      console.error('Delete unit error:', error);
      const errorMessage = error.response?.data?.error || 'Failed to delete unit. Please try again.';
      window.alert(errorMessage);
    }
  };

  const handleTestPrint = async (unitId) => {
    try {
      setTestPrintLoading(unitId);
      await api.post(`/units/${unitId}/test-print`);
      window.alert('Test print successful!');
    } catch {
      window.alert('Test print failed.');
    } finally {
      setTestPrintLoading(null);
    }
  };

  const filteredUnits = units.filter(unit => {
    if (!unit) return false;
    const search = searchTerm.toLowerCase();
    return (
      (unit.name || '').toLowerCase().includes(search) ||
      (unit.code || '').toLowerCase().includes(search) ||
      (unit.printer_ip || '').toLowerCase().includes(search) ||
      (unit.printer_port || '').toString().includes(search)
    );
  });

  if (loading) {
    return (
      <Layout>
        <AdminNavbar>
          <Loading />
        </AdminNavbar>
      </Layout>
    );
  }

  return (
    <Layout showThemeToggle={false}>
      <AdminNavbar>
        <div className={`min-h-screen p-6 transition-all duration-300 ease-in-out ${isDark
          ? 'bg-gradient-to-br from-slate-900 via-[#0f172a] to-black text-white'
          : 'bg-gradient-to-br from-amber-100 via-white to-slate-100 text-gray-900'
          }`}>
          <div className="max-w-7xl mx-auto">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-6">
              <div key="header-text">
                <h1 className="text-3xl font-extrabold bg-gradient-to-r from-primary via-primary-light to-primary-dark bg-clip-text text-transparent">
                  Units
                </h1>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                  Manage store locations and settings
                </p>
              </div>

              {/* Search Bar */}
              <div key="search-bar" className="relative group w-full sm:w-72">
                <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors duration-300 ${isDark ? 'text-slate-500 group-focus-within:text-primary' : 'text-slate-400 group-focus-within:text-primary-dark'}`}>
                  <FaSearch />
                </div>
                <input
                  type="text"
                  placeholder="Search units..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border-2 outline-none transition-all duration-300 ${isDark
                    ? 'bg-slate-900/50 border-slate-800 text-slate-100 focus:border-primary/50 focus:ring-primary/10'
                    : 'bg-white border-slate-200 text-gray-900 focus:border-primary/50 focus:ring-primary/10 shadow-sm shadow-slate-200/50'
                    } focus:ring-4`}
                />
              </div>

              <button
                key="add-btn"
                onClick={() => {
                  setEditingUnit(null);
                  setFormData({
                    name: '',
                    code: '',
                    printer_ip: '',
                    printer_port: 9100,
                    is_active: true
                  });
                  setShowModal(true);
                }}
                className="flex items-center gap-2 px-5 py-3 rounded-xl
                         !bg-[#fac639] text-slate-900 font-bold
                         shadow-lg shadow-primary/30
                         hover:!bg-[#e9b62f] hover:scale-105 transition"
              >
                <FaPlus /> Add Unit
              </button>
            </div>

            {/* CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
              {Array.isArray(filteredUnits) && filteredUnits.length > 0 ? (
                filteredUnits.map((unit) => (
                  <div
                    key={unit.id}
                    className={`card-animate card-hover group relative flex flex-col rounded-xl overflow-hidden p-4 transition-all duration-500 ${isDark
                      ? 'bg-slate-900 text-white shadow-lg shadow-black/30'
                      : 'bg-white text-gray-900 border border-gray-200 shadow-sm'
                      }`}
                  >
                    {/* Status & Icon Area */}
                    <div className={`relative h-32 flex items-center justify-center p-4 transition-colors duration-500 ${isDark ? 'bg-gradient-to-b from-slate-800/80 to-slate-900' : 'bg-gradient-to-b from-blue-50/80 to-white'}`}>
                      <div className={`relative h-20 w-20 rounded-full flex items-center justify-center shadow-xl transition-transform duration-500 group-hover:scale-110 ${isDark ? 'bg-slate-700 text-primary' : 'bg-white text-primary-dark'
                        }`}>
                        <FaBuilding className="text-3xl opacity-20 absolute" />
                        <span className="text-2xl font-black">{unit.code?.substring(0, 2).toUpperCase()}</span>
                      </div>
                      <div className={`absolute top-4 right-4 px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-lg backdrop-blur-sm z-20 ${unit.is_active
                        ? 'bg-emerald-500/90 text-white shadow-emerald-500/30'
                        : 'bg-rose-500/90 text-white shadow-rose-500/30'
                        }`}>
                        {unit.is_active ? 'Active' : 'Inactive'}
                      </div>
                    </div>

                    {/* Content Area */}
                    <div className="p-6 flex flex-col flex-1">
                      <h3 className={`font-extrabold text-xl leading-snug mb-1 ${isDark ? 'text-white' : 'text-black'}`}>
                        {unit.name}
                      </h3>
                      <p className={`text-xs font-bold tracking-widest uppercase opacity-50 mb-4`}>
                        Branch Code: {unit.code}
                      </p>

                      <div className="space-y-2 mb-6">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="opacity-50">IP:</span>
                          <span className="font-mono font-bold text-orange-500">{unit?.printer_ip}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="opacity-50">Port:</span>
                          <span className="font-bold">{unit?.printer_port}</span>
                        </div>
                      </div>

                      {/* ACTIONS */}
                      <div className="mt-auto grid grid-cols-3 gap-2 opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-300">
                        <button
                          type="button"
                          onClick={() => handleOpenModal(unit)}
                          className={`${compactIconBtn} flex items-center justify-center rounded-lg font-medium transition-colors bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400 dark:hover:bg-indigo-900/50`}
                          title="Edit"
                        >
                          <FaEdit />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTestPrint(unit.id)}
                          disabled={testPrintLoading === unit.id}
                          className={`${compactIconBtn} flex items-center justify-center rounded-lg font-medium transition-colors bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:hover:bg-emerald-900/50`}
                          title="Test Print"
                        >
                          {testPrintLoading === unit.id ? (
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <FaPrint />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(unit.id)}
                          className={`${compactIconBtn} flex items-center justify-center rounded-lg font-medium transition-colors bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50`}
                          title="Delete"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className={`col-span-full py-12 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                  <p className={`text-lg font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    {searchTerm ? `No units match "${searchTerm}"` : 'No units found. Add your first unit to get started.'}
                  </p>
                </div>
              )}
            </div>

            {/* Modal */}
            {showModal && (
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                <div className={`w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl transition-all duration-300
                ${isDark ? 'bg-slate-900 border border-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-900'}`}>
                  {/* Modal Header */}
                  <div className="relative px-8 py-5 bg-[#fac639] text-slate-900">
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-2xl font-black uppercase tracking-tight">
                          {editingUnit ? 'Edit Unit' : 'New Unit'}
                        </h2>
                        <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest">
                          {editingUnit ? 'Update existing unit' : 'Add new branch'}
                        </p>
                      </div>
                      <button
                        onClick={handleCloseModal}
                        className="p-2 hover:bg-black/10 rounded-full transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Modal Body */}
                  <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="col-span-1 sm:col-span-2">
                        <label className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Unit Name</label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                          placeholder="e.g. Main Branch"
                          required
                        />
                      </div>

                      <div>
                        <label className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Branch Code</label>
                        <input
                          type="text"
                          value={formData.code}
                          onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                          className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                          placeholder="e.g. B01"
                          required
                        />
                      </div>

                      <div>
                        <label className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Printer IP</label>
                        <input
                          type="text"
                          value={formData.printer_ip}
                          onChange={(e) => setFormData({ ...formData, printer_ip: e.target.value })}
                          className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                          placeholder="192.168.1.100"
                          required
                        />
                      </div>

                      <div>
                        <label className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Port</label>
                        <input
                          type="number"
                          value={formData.printer_port}
                          onChange={(e) => setFormData({ ...formData, printer_port: Number(e.target.value) })}
                          className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                          placeholder="9100"
                          required
                        />
                      </div>
                    </div>

                    <div className={`flex items-center gap-3 p-4 rounded-xl border-2 border-dashed transition-colors
                    ${formData.is_active
                        ? (isDark ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700')
                        : (isDark ? 'bg-slate-800/50 border-slate-700 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-500')
                      }`}>
                      <div className="relative flex items-center">
                        <input
                          type="checkbox"
                          id="is_active"
                          checked={formData.is_active}
                          onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                          className="w-5 h-5 rounded border-2 border-current text-emerald-500 focus:ring-emerald-500 cursor-pointer transition-all"
                        />
                      </div>
                      <label htmlFor="is_active" className="cursor-pointer select-none text-sm font-black uppercase tracking-wide">
                        {formData.is_active ? 'Unit is Active' : 'Unit is Inactive'}
                      </label>
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button
                        type="submit"
                        className="flex-[2] py-4 rounded-xl !bg-[#fac639] text-slate-900 font-black uppercase tracking-wider shadow-lg shadow-primary/30 hover:!bg-[#e9b62f] hover:scale-[1.02] active:scale-95 transition-all"
                      >
                        {editingUnit ? 'Update Unit' : 'Create Unit'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCloseModal}
                        className={`flex-1 py-4 rounded-xl font-bold uppercase tracking-wider transition-all
                        ${isDark ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </AdminNavbar>
    </Layout>
  );
};

export default Units;