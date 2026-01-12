import { Link, useNavigate } from 'react-router-dom';
import xtownDarkLogo from '../assets/Xtown-dark-logo.png';
import xtownWhiteLogo from '../assets/X-white-logo.png';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const Layout = ({ children, showFooter = true }) => {
  const { isDark } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-gray-900'
        }`}
    >
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="flex-1 w-full max-w-[1800px] mx-auto p-4 lg:p-10 space-y-8">
          {children}
        </div>
      </main>

      {showFooter && (
        <footer
          className={`border-t py-8 px-8 transition-all duration-300 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'
            }`}
        >
          <div className="max-w-[1800px] mx-auto">
            <div className="flex flex-col lg:flex-row justify-between items-center gap-8">
              <div className="flex gap-3 items-center">
                <p className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-gray-400'}`}>
                  Powered by
                </p>
                <img
                  src={isDark ? xtownWhiteLogo : xtownDarkLogo}
                  alt="XTOWN"
                  className="h-5 opacity-80"
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-black uppercase tracking-widest">
                {[
                  { to: '/policies/terms', label: 'Terms' },
                  { to: '/policies/privacy', label: 'Privacy' },
                  { to: '/policies/refund', label: 'Refund' },
                  { to: '/policies/shipping', label: 'Shipping' }
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`transition-all ${isDark
                      ? 'text-slate-400 hover:text-[var(--primary)]'
                      : 'text-gray-600 hover:text-[var(--primary)]'
                      }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </footer>
      )}

    </div>
  );
};

export default Layout;

