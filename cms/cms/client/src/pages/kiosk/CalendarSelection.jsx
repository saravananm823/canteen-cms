import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrder } from '../../context/OrderContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import Layout from '../../components/Layout.jsx';
import Loading from '../../components/Loading.jsx';
import { FaArrowLeft, FaSignOutAlt, FaCalendarAlt, FaCheck, FaChevronRight } from 'react-icons/fa';
import { useTheme } from '../../context/ThemeContext.jsx';

// Helper to format a JS Date as YYYY-MM-DD using local time (no UTC shift)
const toLocalDateString = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const CalendarSelection = () => {
  const { selectedDates, setSelectedDates, calculatePerDayTotal } = useOrder();
  const navigate = useNavigate();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [days, setDays] = useState([]);
  const [selectAllMonth, setSelectAllMonth] = useState(false);
  const { isDark } = useTheme();
  const { logout } = useAuth();

  useEffect(() => {
    generateCalendarDays();
  }, [currentMonth]);

  // Keep select-all checkbox in sync with current month + selectedDates
  useEffect(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthDates = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      if (!isDateBlocked(date) && date.getDay() !== 0) { // Exclude sundays and blocked dates
        monthDates.push(toLocalDateString(date));
      }
    }

    // Only set true if there are actually select-able dates in this month
    const allSelected = monthDates.length > 0 && monthDates.every(d => selectedDates.includes(d));
    setSelectAllMonth(allSelected);
  }, [currentMonth, selectedDates]);

  const isDateBlocked = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    // Strictly past dates are always blocked
    if (checkDate < today) return true;

    // Today is blocked if time is > 10:30 AM
    if (checkDate.getTime() === today.getTime()) {
      const now = new Date();
      if (now.getHours() > 10 || (now.getHours() === 10 && now.getMinutes() > 30)) {
        return true;
      }
    }
    return false;
  };

  const generateCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const calendarDays = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      calendarDays.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      calendarDays.push(date);
    }

    setDays(calendarDays);
  };

  const toggleDate = (date) => {
    if (!date) return;
    if (isDateBlocked(date)) return;

    const dateStr = toLocalDateString(date);
    if (selectedDates.includes(dateStr)) {
      setSelectedDates(selectedDates.filter(d => d !== dateStr));
    } else {
      setSelectedDates([...selectedDates, dateStr]);
    }
  };

  const isDateSelected = (date) => {
    if (!date) return false;
    return selectedDates.includes(toLocalDateString(date));
  };

  const isSunday = (date) => {
    if (!date) return false;
    return date.getDay() === 0;
  };

  const handleToggleSelectAll = (event) => {
    const checked = event.target.checked;
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthDates = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      if (!isDateBlocked(date) && date.getDay() !== 0) {
        monthDates.push(toLocalDateString(date));
      }
    }

    if (checked) {
      // Merge unique
      const uniqueDates = new Set([...selectedDates, ...monthDates]);
      setSelectedDates(Array.from(uniqueDates));
      setSelectAllMonth(true);
    } else {
      // Remove current month's dates
      const remaining = selectedDates.filter(d => !monthDates.includes(d));
      setSelectedDates(remaining);
      setSelectAllMonth(false);
    }
  };

  const handleContinue = () => {
    if (selectedDates.length === 0) {
      alert('Please select at least one date');
      return;
    }
    // New Flow: Go to Payment Page
    navigate('/kiosk/payment');
  };

  const handleLogout = async () => {
    if (confirm('Are you sure you want to logout?')) {
      await logout();
    }
  };

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const perDayTotal = calculatePerDayTotal();
  const grandTotal = perDayTotal * selectedDates.length;

  return (
    <Layout>
      <div className={`min-h-screen ${isDark ? 'bg-gradient-to-br from-gray-900 to-black text-white' : 'bg-gray-50 text-gray-900'} pb-24`}>
        {/* Header */}
        <div className={`sticky top-0 z-40 backdrop-blur-md ${isDark ? 'bg-gray-900/90 border-b border-gray-800' : 'bg-white/90 border-b border-gray-200'}`}>
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/kiosk/products')}
                className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
              >
                <FaArrowLeft />
              </button>
              <div className="flex flex-col">
                <h1 className="text-xl font-bold leading-none">Pick Dates</h1>
                <span className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  Select days for food delivery
                </span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className={`p-2 rounded-lg text-sm font-medium transition-colors ${isDark ? 'text-red-400 hover:bg-red-500/10' : 'text-red-500 hover:bg-red-50'}`}
            >
              <FaSignOutAlt className="inline mr-1" /> Logout
            </button>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 py-6">

          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={previousMonth}
              className={`p-3 rounded-full shadow-lg transition-all ${isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-white hover:bg-gray-100'}`}
            >
              ‹
            </button>
            <h2 className="text-xl font-bold">
              {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
            </h2>
            <button
              onClick={nextMonth}
              className={`p-3 rounded-full shadow-lg transition-all ${isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-white hover:bg-gray-100'}`}
            >
              ›
            </button>
          </div>

          {/* Calendar Grid */}
          <div className={`rounded-3xl shadow-2xl overflow-hidden mb-8 ${isDark ? 'bg-gray-800/50' : 'bg-white'}`}>

            {/* Days Header */}
            <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
              {dayNames.map(day => (
                <div key={day} className={`text-center py-4 text-sm font-bold uppercase tracking-wider ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {day}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 p-2 gap-1 sm:gap-2 bg-opacity-50">
              {days.map((date, index) => {
                if (!date) return <div key={`empty-${index}`} className="aspect-square"></div>;

                const isBlocked = isDateBlocked(date);
                const sunday = isSunday(date);
                const isDisabled = sunday || isBlocked;
                const selected = isDateSelected(date);
                const dateStr = toLocalDateString(date);

                return (
                  <button
                    key={dateStr}
                    onClick={() => !isDisabled && toggleDate(date)}
                    disabled={isDisabled}
                    className={`
                            relative aspect-square rounded-2xl flex flex-col items-center justify-center transition-all duration-200
                            ${isDisabled
                        ? isDark ? 'opacity-30 cursor-not-allowed' : 'opacity-30 bg-gray-100 cursor-not-allowed'
                        : selected
                          ? 'bg-gradient-to-br from-orange-500 to-pink-500 text-white shadow-lg scale-[0.95]'
                          : isDark ? 'bg-gray-700/50 hover:bg-gray-700 text-gray-200' : 'bg-gray-50 hover:bg-white hover:shadow-md text-gray-700'
                      }
                         `}
                  >
                    <span className={`text-lg sm:text-2xl font-bold ${isDisabled ? 'font-normal' : ''}`}>
                      {date.getDate()}
                    </span>

                    {/* Selection Indicator */}
                    {selected && (
                      <div className="absolute top-2 right-2">
                        <FaCheck className="text-[10px] sm:text-xs" />
                      </div>
                    )}

                    {/* Status Dots */}
                    {isBlocked && !sunday && (
                      <span className="text-[10px] opacity-70 mt-1">Closed</span>
                    )}
                    {sunday && (
                      <span className="text-[10px] text-red-400 opacity-70 mt-1">Holiday</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Footer Actions */}
            <div className={`p-4 border-t ${isDark ? 'border-gray-700 bg-gray-900/30' : 'border-gray-100 bg-gray-50/50'}`}>
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors ${selectAllMonth ? 'bg-orange-500 border-orange-500 text-white' : 'border-gray-400'}`}>
                  {selectAllMonth && <FaCheck className="text-xs" />}
                </div>
                <input
                  type="checkbox"
                  className="hidden"
                  checked={selectAllMonth}
                  onChange={handleToggleSelectAll}
                />
                <span className="font-medium text-sm sm:text-base">Select whole month</span>
              </label>
            </div>
          </div>
        </div>

        {/* Floating Bottom Bar */}
        <div className={`fixed bottom-0 left-0 right-0 p-4 border-t backdrop-blur-xl ${isDark ? 'bg-gray-900/80 border-gray-800' : 'bg-white/90 border-gray-200'}`}>
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex flex-col">
              <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Total for {selectedDates.length} days
              </span>
              <div className="text-2xl font-black bg-gradient-to-r from-orange-500 to-pink-600 bg-clip-text text-transparent">
                ₹{grandTotal.toFixed(2)}
              </div>
            </div>

            <button
              onClick={handleContinue}
              disabled={selectedDates.length === 0}
              className={`
                    px-8 py-3 rounded-2xl font-bold text-lg flex items-center gap-2 shadow-xl transition-all
                    ${selectedDates.length === 0
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed opacity-50'
                  : 'bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:scale-105 hover:shadow-orange-500/25'
                }
                 `}
            >
              Proceed <FaChevronRight />
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default CalendarSelection;
