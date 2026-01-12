import { createContext, useContext, useState, useEffect } from 'react';
import api from '../config/api.js';

const AuthContext = createContext();

const STORAGE_KEY = 'prithvi_auth_user';
const TOKEN_KEY = 'prithvi_auth_token';

// Load user from localStorage
const loadUserFromStorage = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error loading user from localStorage:', error);
  }
  return null;
};

// Save user to localStorage
const saveUserToStorage = (user) => {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch (error) {
    console.error('Error saving user to localStorage:', error);
  }
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  // Load from localStorage immediately for instant UI
  const [user, setUser] = useState(() => loadUserFromStorage());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const storedUser = loadUserFromStorage();
    const storedToken = localStorage.getItem(TOKEN_KEY);

    if (!storedUser || !storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    setUser(storedUser);

    try {
      const response = await api.get('/auth/me');
      const userData = response.data.user;
      setUser(userData);
      saveUserToStorage(userData);
    } catch (error) {
      console.warn('Auth check failed, clearing auth state:', error);
      try {
        localStorage.removeItem(TOKEN_KEY);
        saveUserToStorage(null);
      } catch (e) {
        console.error('Error clearing auth storage:', e);
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password });
      const { user: userData, token, redirect } = response.data;
      setUser(userData);
      saveUserToStorage(userData); // Persist to localStorage
      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
      }
      return { success: true, user: userData, redirect };
    } catch (error) {
      return { success: false, error: error.response?.data?.error || 'Login failed' };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear all auth state
      setUser(null);
      saveUserToStorage(null);

      // Clear all localStorage to prevent any cached data
      try {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(STORAGE_KEY);
        // Clear any other potential cached data
        localStorage.removeItem('productViewMode');
      } catch (e) {
        console.error('Error clearing storage:', e);
      }

      // Force a complete page reload to /login with cache-busting to ensure fresh state
      // This prevents React Router from reusing cached components
      // and ensures the kiosk login page is shown, not admin login
      window.location.href = `/login?t=${Date.now()}`;
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

