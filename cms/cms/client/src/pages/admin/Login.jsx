import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';
import { RiLockPasswordFill, RiLockUnlockFill, RiUser3Fill, RiKey2Fill, RiArrowRightLine, RiStore3Fill } from 'react-icons/ri';
import { FaUtensils, FaUserCircle, FaUserShield } from 'react-icons/fa';

const AdminLogin = () => {
  // Common State
  const [width, setWidth] = useState(window.innerWidth);
  const [focused, setFocused] = useState(null);
  const [activeTab, setActiveTab] = useState('user'); // New local state for UI toggle

  // User Login State
  const [userUsername, setUserUsername] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [userError, setUserError] = useState('');
  const [userLoading, setUserLoading] = useState(false);

  // Admin Login State
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminRole, setAdminRole] = useState('admin');

  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = width < 768;

  // --- Handlers ---
  const handleUserLogin = async (e) => {
    e.preventDefault();
    setUserError('');
    setUserLoading(true);

    const result = await login(userUsername, userPassword);

    if (result.success) {
      if (result.user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        if (!result.user.unit_id) {
          setUserError('You are not assigned to a unit. Please contact administrator.');
        } else {
          navigate('/kiosk/products');
        }
      }
    } else {
      setUserError(result.error || 'Login failed');
    }
    setUserLoading(false);
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminError('');
    setAdminLoading(true);

    const result = await login(adminUsername, adminPassword);

    if (result.success) {
      const userRole = result.user.role;
      if (userRole === 'admin') navigate('/admin/dashboard');
      else if (userRole === 'chef') navigate('/kitchen/orders');
      else if (userRole === 'analyst') navigate('/admin/dashboard');
      else setAdminError('Unauthorized role for admin portal.');
    } else {
      setAdminError(result.error || 'Login failed');
    }

    setAdminLoading(false);
  };

  // Kept for compatibility but maps to tab switch
  const scrollToAdmin = () => {
    setActiveTab('admin');
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen w-full bg-[#0f172a] text-white overflow-hidden font-sans">

      {/* 1. HERO IMAGE SECTION (Compact Banner on Mobile) */}
      <div className="relative w-full h-[22vh] min-h-[160px] lg:h-auto lg:flex-1 bg-slate-900 flex justify-center items-center shrink-0 overflow-hidden">
        {/* Background Overlay */}
        <div className="absolute inset-0 z-10 opacity-60">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-600/40 to-rose-900/60 mix-blend-overlay"></div>
        </div>

        {/* Hero Image */}
        <img
          src="https://images.unsplash.com/photo-1589301760014-d929f3979dbc?q=80&w=2070&auto=format&fit=crop"
          alt="South Indian Canteen Food"
          className="absolute inset-0 w-full h-full object-cover opacity-80 lg:hover:scale-105 transition-transform duration-[20s]"
        />

        {/* Hero Content (Super Compact on Mobile) */}
        <div className="relative z-20 p-4 lg:p-8 text-center max-w-lg flex flex-col items-center justify-center">
          <div className="w-10 h-10 lg:w-24 lg:h-24 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full mx-auto mb-1 lg:mb-8 flex items-center justify-center shadow-xl shadow-orange-500/30 ring-2 lg:ring-4 ring-orange-500/20 backdrop-blur-sm animate-pulse-slow">
            <FaUtensils className="text-sm lg:text-4xl text-white drop-shadow-md" />
          </div>
          <h1 className="text-xl lg:text-6xl font-black mb-0 lg:mb-6 tracking-tight drop-shadow-lg text-white">Flavor<span className="text-amber-500">Sync</span></h1>
          <p className="hidden lg:block text-xl text-slate-100 font-medium leading-relaxed drop-shadow-md max-w-md mx-auto">
            Authentic tastes, managed smartly. <br />
            <span className="text-amber-400 text-base mt-2 block opacity-90">Idli • Dosa • Chai • Meals</span>
          </p>
        </div>
      </div>

      {/* 2. RIGHT SIDE - LOGIN FORM */}
      <div className="flex-1 flex flex-col justify-center items-center p-3 lg:p-12 relative bg-[#0f172a] w-full overflow-hidden">

        <div className="w-full max-w-sm lg:max-w-md relative z-10 flex flex-col justify-center h-full">
          {/* Header */}
          <div className="text-center mb-2 lg:mb-10 shrink-0">
            <h2 className="text-xl lg:text-3xl font-bold mb-0.5 lg:mb-2 tracking-tight">Welcome Back</h2>
            <p className="text-slate-400 text-[10px] lg:text-sm">Please sign in to continue</p>
          </div>

          {/* TABS */}
          <div className="grid grid-cols-2 p-1 bg-slate-800/50 rounded-lg lg:rounded-2xl mb-3 lg:mb-8 relative overflow-hidden border border-slate-700/50 backdrop-blur-sm shrink-0">
            <button
              onClick={() => setActiveTab('user')}
              className={`flex items-center justify-center gap-2 py-2 lg:py-3 rounded-md lg:rounded-xl text-[10px] lg:text-sm font-bold transition-all duration-300 ${activeTab === 'user' ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20' : 'text-slate-400 hover:text-white'}`}
            >
              <FaUserCircle className="text-sm lg:text-lg" /> Kiosk User
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`flex items-center justify-center gap-2 py-2 lg:py-3 rounded-md lg:rounded-xl text-[10px] lg:text-sm font-bold transition-all duration-300 ${activeTab === 'admin' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-white'}`}
            >
              <FaUserShield className="text-sm lg:text-lg" /> Admin Portal
            </button>
          </div>

          {/* CARD CONTENT */}
          <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl lg:rounded-3xl p-4 lg:p-8 backdrop-blur-md shadow-2xl shrink-0">

            {/* USER FORM */}
            {activeTab === 'user' && (
              <form onSubmit={handleUserLogin} className="space-y-3 lg:space-y-5 animate-slide-up">
                {userError && (
                  <div className="p-2 lg:p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg lg:rounded-xl flex items-center gap-2 lg:gap-3 text-rose-400 text-[10px] lg:text-sm font-medium">
                    <RiLockPasswordFill /> {userError}
                  </div>
                )}

                <div className="space-y-0.5 lg:space-y-1.5">
                  <label className="text-[9px] lg:text-xs font-bold uppercase text-slate-500 tracking-wider ml-1">Username</label>
                  <div className="relative group">
                    <div className={`absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 transition-colors ${focused === 'userUsername' ? 'text-orange-500' : 'text-slate-500'}`}>
                      <RiUser3Fill size={16} className="lg:w-5 lg:h-5" />
                    </div>
                    <input
                      type="text"
                      value={userUsername}
                      onChange={(e) => setUserUsername(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-700 text-white px-9 lg:px-12 py-2.5 lg:py-3.5 rounded-lg lg:rounded-xl focus:outline-none focus:border-orange-500 transition-all font-medium placeholder:text-slate-600 text-xs lg:text-base"
                      placeholder="Enter username"
                      onFocus={() => setFocused('userUsername')}
                      onBlur={() => setFocused(null)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-0.5 lg:space-y-1.5">
                  <label className="text-[9px] lg:text-xs font-bold uppercase text-slate-500 tracking-wider ml-1">Password</label>
                  <div className="relative group">
                    <div className={`absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 transition-colors ${focused === 'userPassword' ? 'text-orange-500' : 'text-slate-500'}`}>
                      <RiLockPasswordFill size={16} className="lg:w-5 lg:h-5" />
                    </div>
                    <input
                      type={showUserPassword ? 'text' : 'password'}
                      value={userPassword}
                      onChange={(e) => setUserPassword(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-700 text-white px-9 lg:px-12 py-2.5 lg:py-3.5 rounded-lg lg:rounded-xl focus:outline-none focus:border-orange-500 transition-all font-medium placeholder:text-slate-600 text-xs lg:text-base"
                      placeholder="••••••••"
                      onFocus={() => setFocused('userPassword')}
                      onBlur={() => setFocused(null)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowUserPassword(!showUserPassword)}
                      className="absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                    >
                      {showUserPassword ? <RiLockUnlockFill size={16} className="lg:w-5 lg:h-5" /> : <RiLockPasswordFill size={16} className="lg:w-5 lg:h-5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-1 lg:pt-2">
                  <button
                    type="submit"
                    disabled={userLoading}
                    className="w-full bg-gradient-to-r from-orange-500 to-amber-600 text-white font-bold py-3 lg:py-4 rounded-lg lg:rounded-xl shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-xs lg:text-base"
                  >
                    {userLoading ? (
                      <div className="w-4 h-4 lg:w-5 lg:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>Sign In <RiArrowRightLine /></>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* ADMIN FORM */}
            {activeTab === 'admin' && (
              <form onSubmit={handleAdminLogin} className="space-y-3 lg:space-y-5 animate-slide-up">
                {adminError && (
                  <div className="p-2 lg:p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg lg:rounded-xl flex items-center gap-2 lg:gap-3 text-rose-400 text-[10px] lg:text-sm font-medium">
                    <RiLockPasswordFill /> {adminError}
                  </div>
                )}

                <div className="space-y-0.5 lg:space-y-1.5">
                  <label className="text-[9px] lg:text-xs font-bold uppercase text-slate-500 tracking-wider ml-1">Role</label>
                  <div className="relative">
                    <div className={`absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 transition-colors ${focused === 'adminRole' ? 'text-indigo-500' : 'text-slate-500'}`}>
                      <RiKey2Fill size={16} className="lg:w-5 lg:h-5" />
                    </div>
                    <select
                      value={adminRole}
                      onChange={(e) => setAdminRole(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-700 text-white pl-9 pr-4 lg:pl-12 lg:pr-4 py-2.5 lg:py-3.5 rounded-lg lg:rounded-xl focus:outline-none focus:border-indigo-500 transition-all font-medium appearance-none cursor-pointer text-xs lg:text-base"
                      onFocus={() => setFocused('adminRole')}
                      onBlur={() => setFocused(null)}
                    >
                      <option value="admin">Admin Dashboard</option>
                      <option value="chef">Kitchen Console</option>
                      <option value="analyst">Analytics Viewer</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-0.5 lg:space-y-1.5">
                  <label className="text-[9px] lg:text-xs font-bold uppercase text-slate-500 tracking-wider ml-1">Admin ID</label>
                  <div className="relative group">
                    <div className={`absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 transition-colors ${focused === 'adminUsername' ? 'text-indigo-500' : 'text-slate-500'}`}>
                      <RiUser3Fill size={16} className="lg:w-5 lg:h-5" />
                    </div>
                    <input
                      type="text"
                      value={adminUsername}
                      onChange={(e) => setAdminUsername(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-700 text-white px-9 lg:px-12 py-2.5 lg:py-3.5 rounded-lg lg:rounded-xl focus:outline-none focus:border-indigo-500 transition-all font-medium placeholder:text-slate-600 text-xs lg:text-base"
                      placeholder="Enter admin ID"
                      onFocus={() => setFocused('adminUsername')}
                      onBlur={() => setFocused(null)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-0.5 lg:space-y-1.5">
                  <label className="text-[9px] lg:text-xs font-bold uppercase text-slate-500 tracking-wider ml-1">Secure Key</label>
                  <div className="relative group">
                    <div className={`absolute left-3 lg:left-4 top-1/2 -translate-y-1/2 transition-colors ${focused === 'adminPassword' ? 'text-indigo-500' : 'text-slate-500'}`}>
                      <RiLockPasswordFill size={16} className="lg:w-5 lg:h-5" />
                    </div>
                    <input
                      type={showAdminPassword ? 'text' : 'password'}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-700 text-white px-9 lg:px-12 py-2.5 lg:py-3.5 rounded-lg lg:rounded-xl focus:outline-none focus:border-indigo-500 transition-all font-medium placeholder:text-slate-600 text-xs lg:text-base"
                      placeholder="••••••••"
                      onFocus={() => setFocused('adminPassword')}
                      onBlur={() => setFocused(null)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword(!showAdminPassword)}
                      className="absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                    >
                      {showAdminPassword ? <RiLockUnlockFill size={16} className="lg:w-5 lg:h-5" /> : <RiLockPasswordFill size={16} className="lg:w-5 lg:h-5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-1 lg:pt-2">
                  <button
                    type="submit"
                    disabled={adminLoading}
                    className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold py-3 lg:py-4 rounded-lg lg:rounded-xl shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/40 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-xs lg:text-base"
                  >
                    {adminLoading ? (
                      <div className="w-4 h-4 lg:w-5 lg:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>Access Portal <RiArrowRightLine /></>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          <p className="text-center text-slate-500 text-[10px] lg:text-xs mt-3 lg:mt-8 opacity-60">
            © 2026 FlavorSync Canteen Management System
          </p>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes slideUp {
             from { opacity: 0; transform: translateY(10px); }
             to { opacity: 1; transform: translateY(0); }
          }
          .animate-slide-up { animation: slideUp 0.4s ease-out forwards; }
        `
      }} />
    </div>
  );
};

export default AdminLogin;