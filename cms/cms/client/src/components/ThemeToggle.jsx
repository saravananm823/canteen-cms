import { FiMoon, FiSun } from 'react-icons/fi';
import { useTheme } from '../context/ThemeContext.jsx';

const baseBtn =
  'flex items-center gap-2 rounded-lg px-4 py-2 shadow-lg transition-all duration-300 border font-bold';

const ThemeToggle = ({ variant = 'floating' }) => {
  const { theme, toggleTheme, isDark } = useTheme();

  const sharedClasses = isDark
    ? 'bg-slate-800/80 border-slate-700 text-amber-200 hover:border-amber-400 hover:text-white hover:scale-105 active:scale-95'
    : 'bg-white border-gray-200 text-gray-700 hover:border-slate-400 hover:text-slate-900 hover:scale-105 active:scale-95';

  const content = isDark ? <FiSun size={20} /> : <FiMoon size={20} />;

  if (variant === 'inline') {
    return (
      <button onClick={toggleTheme} className={`${baseBtn} ${sharedClasses} !p-2.5`}>
        {content}
      </button>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      className={`${baseBtn} ${sharedClasses} fixed bottom-8 right-8 z-40 backdrop-blur-md !p-3.5`}
      aria-label="Toggle theme"
    >
      {content}
    </button>
  );
};

export default ThemeToggle;

