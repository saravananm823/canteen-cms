import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { OrderProvider } from './context/OrderContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

// Kiosk pages (NO login page)
import ProductSelection from './pages/kiosk/ProductSelection.jsx';
import CalendarSelection from './pages/kiosk/CalendarSelection.jsx';
import Payment from './pages/kiosk/Payment.jsx';
import Success from './pages/kiosk/Success.jsx';

// Admin pages
import AdminLogin from './pages/admin/Login.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Products from './pages/admin/Products.jsx';
import Units from './pages/admin/Units.jsx';
import Logs from './pages/admin/Logs.jsx';
import Users from './pages/admin/Users.jsx';
import AdminCheckout from './pages/admin/AdminCheckout.jsx';

// Policy pages
import Terms from './pages/policies/Terms.jsx';
import Privacy from './pages/policies/Privacy.jsx';
import Refund from './pages/policies/Refund.jsx';
import Shipping from './pages/policies/Shipping.jsx';
import VerifyBill from './pages/public/VerifyBill.jsx';

// Kitchen pages
import KitchenLogin from './pages/kitchen/kitchenlogin.jsx';
import KitchenOrders from './pages/kitchen/KitchenOrders.jsx';

const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      {/* ADMIN LOGIN (ONLY LOGIN PAGE) */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* ADMIN ROUTES */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin', 'analyst', 'analytics_viewer']}>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/products"
        element={
          <ProtectedRoute requireAdmin>
            <Products />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/units"
        element={
          <ProtectedRoute requireAdmin>
            <Units />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/logs"
        element={
          <ProtectedRoute requireAdmin>
            <Logs />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute requireAdmin>
            <Users />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/checkout"
        element={
          <ProtectedRoute requireAdmin>
            <AdminCheckout />
          </ProtectedRoute>
        }
      />

      {/* KIOSK PAGES (NO LOGIN PAGE) */}
      <Route
        path="/kiosk/products"
        element={
          <ProtectedRoute>
            <OrderProvider>
              <ProductSelection />
            </OrderProvider>
          </ProtectedRoute>
        }
      />
      <Route
        path="/kiosk/calendar"
        element={
          <ProtectedRoute>
            <OrderProvider>
              <CalendarSelection />
            </OrderProvider>
          </ProtectedRoute>
        }
      />
      <Route
        path="/kiosk/payment"
        element={
          <ProtectedRoute>
            <OrderProvider>
              <Payment />
            </OrderProvider>
          </ProtectedRoute>
        }
      />
      <Route
        path="/kiosk/success"
        element={
          <ProtectedRoute>
            <OrderProvider>
              <Success />
            </OrderProvider>
          </ProtectedRoute>
        }
      />

      {/* POLICY PAGES */}
      <Route path="/policies/terms" element={<Terms />} />
      <Route path="/policies/privacy" element={<Privacy />} />
      <Route path="/policies/refund" element={<Refund />} />
      <Route path="/policies/shipping" element={<Shipping />} />

      {/* PUBLIC VERIFICATION */}
      <Route path="/verify/:token" element={<VerifyBill />} />

      {/* KITCHEN ROUTES */}
      <Route path="/kitchen/login" element={<KitchenLogin />} />
      <Route
        path="/kitchen/orders"
        element={
          <ProtectedRoute allowedRoles={['chef', 'admin']}>
            <KitchenOrders />
          </ProtectedRoute>
        }
      />

      {/* DEFAULT REDIRECT */}
      <Route
        path="/"
        element={
          user ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <Navigate to="/admin/login" replace />
          )
        }
      />

      {/* FALLBACK */}
      <Route path="*" element={<Navigate to="/admin/login" replace />} />
    </Routes>
  );
};

function App() {
  useEffect(() => {
    // Disable right-click (kiosk mode)
    const handleContextMenu = (e) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
