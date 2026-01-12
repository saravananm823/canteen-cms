import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import prithviLogo from '../assets/prithvi_logo.png';
import {
  FaTachometerAlt,
  FaBoxOpen,
  FaCity,
  FaLayerGroup,
  FaUserFriends,
  FaBars,
  FaTimes,
  FaShoppingCart,
  FaSun,
  FaMoon
} from 'react-icons/fa';

const SIDEBAR_OPEN = 'w-64';
const SIDEBAR_COLLAPSED = 'w-20';

const AdminNavbar = ({ children, showThemeToggle = true }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const isActive = (path) => location.pathname === path;

  const navItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: FaTachometerAlt },
    { path: '/admin/checkout', label: 'Checkout', icon: FaShoppingCart, roles: ['admin'] },
    { path: '/admin/products', label: 'Products', icon: FaBoxOpen, roles: ['admin'] },
    { path: '/admin/units', label: 'Units', icon: FaCity, roles: ['admin'] },
    { path: '/admin/logs', label: 'Logs', icon: FaLayerGroup, roles: ['admin'] },
    { path: '/admin/users', label: 'Users', icon: FaUserFriends, roles: ['admin'] }
  ].filter(item => !item.roles || item.roles.includes(user?.role));

  return (
    <>
      {/* ================= TOP HEADER ================= */}
     <header
  className={`fixed top-0 left-0 right-0 z-40 h-16 px-4
  flex items-center justify-between
  backdrop-blur-md
  ${isDark ? 'bg-slate-900/80' : 'bg-white/80'}
  ${collapsed ? 'lg:pl-20' : 'lg:pl-64'}`}
>

        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileOpen(!mobileOpen);
              } else {
                setCollapsed(!collapsed);
              }
            }}
            className="p-2 rounded-lg hover:bg-slate-500/10 transition"
          >
            {mobileOpen ? <FaTimes size={20} /> : <FaBars size={20} />}
          </button>

          <div className="flex items-center gap-2 lg:hidden">
            <img src={prithviLogo} alt="logo" className="h-8 w-8" />
            <span className="font-bold text-lg">Admin Panel</span>
          </div>
        </div>

        {/* RIGHT ACTIONS */}
        <div className="flex items-center gap-4">
          {/* THEME TOGGLE */}
          {showThemeToggle && (
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-slate-500/10 transition"
              title={isDark ? 'Light Mode' : 'Dark Mode'}
            >
              {isDark ? <FaSun size={18} /> : <FaMoon size={18} />}
            </button>
          )}

          {/* ===== LOGOUT (RED BOX ONLY, NO POPUP) ===== */}
          <button
            onClick={logout}
            className={`w-8 h-8 rounded-md border-2 transition
              ${isDark
                ? 'border-rose-600 hover:bg-rose-600/20'
                : 'border-rose-500 hover:bg-rose-100'}
            `}
            title="Logout"
          />
        </div>
      </header>

      {/* ================= MOBILE OVERLAY ================= */}
      <div
        onClick={() => setMobileOpen(false)}
        className={`fixed inset-0 z-40 bg-black/60 lg:hidden
        ${mobileOpen ? 'block' : 'hidden'}`}
      />

      {/* ================= SIDEBAR ================= */}
      <aside
  className={`fixed top-0 left-0 z-50 h-full transition-all duration-300
  ${collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_OPEN}
  ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
  ${isDark ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-800'}
`}
>

        {/* LOGO */}
        <div className="h-16 flex items-center px-4 border-b gap-3">
          <img src={prithviLogo} alt="logo" className="h-9 w-9" />
          {!collapsed && <span className="font-bold">Admin Panel</span>}
        </div>

        {/* NAV ITEMS */}
        <nav className="mt-6 px-3 space-y-2">
          {navItems.map(({ path, label, icon: Icon }) => {
            const active = isActive(path);
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`w-full flex items-center px-4 py-3 rounded-xl text-sm font-bold
                ${active
                  ? 'bg-[#fac639] text-slate-900'
                  : 'hover:bg-slate-500/10'}`}
              >
                <Icon size={20} />
                {!collapsed && <span className="ml-3">{label}</span>}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* ================= MAIN CONTENT ================= */}
      <main className={`pt-16 min-h-screen transition-all ${collapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
        <div className="p-4 lg:p-8">
          {children}
        </div>
      </main>
    </>
  );
};

export default AdminNavbar;
