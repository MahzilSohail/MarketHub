import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './context/store';
import { authService } from './services';

// Layouts
import BuyerLayout from './components/layout/BuyerLayout';
import VendorLayout from './components/layout/VendorLayout';
import AdminLayout from './components/layout/AdminLayout';
import AuthLayout from './components/layout/AuthLayout';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Buyer Pages
import Home from './pages/buyer/Home';
import Products from './pages/buyer/Products';
import ProductDetail from './pages/buyer/ProductDetail';
import Cart from './pages/buyer/Cart';
import Checkout from './pages/buyer/Checkout';
import OrderSuccess from './pages/buyer/OrderSuccess';
import BuyerOrders from './pages/buyer/BuyerOrders';
import BuyerOrderDetail from './pages/buyer/BuyerOrderDetail';
import Profile from './pages/buyer/Profile';

// Vendor Pages
import VendorDashboard from './pages/vendor/VendorDashboard';
import VendorProducts from './pages/vendor/VendorProducts';
import VendorProductForm from './pages/vendor/VendorProductForm';
import VendorOrders from './pages/vendor/VendorOrders';
import VendorOrderDetail from './pages/vendor/VendorOrderDetail';
import VendorPayouts from './pages/vendor/VendorPayouts';
import VendorOnboarding from './pages/vendor/VendorOnboarding';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminVendors from './pages/admin/AdminVendors';
import AdminProducts from './pages/admin/AdminProducts';
import AdminOrders from './pages/admin/AdminOrders';
import AdminDisputes from './pages/admin/AdminDisputes';
import AdminPayouts from './pages/admin/AdminPayouts';
import AdminTransactions from './pages/admin/AdminTransactions';

// Guards
function RequireAuth({ children, roles }) {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

function RequireGuest({ children }) {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { isAuthenticated, setAuth, logout } = useAuthStore();

  // Restore auth on load
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token && isAuthenticated) {
      authService.getMe().then(({ data }) => {
        setAuth(data.user, token, localStorage.getItem('refreshToken'));
      }).catch(() => logout());
    }
  }, []);

  return (
    <Router>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { background: '#1f2937', color: '#fff', borderRadius: '8px' },
          success: { style: { background: '#065f46', color: '#fff' } },
          error: { style: { background: '#7f1d1d', color: '#fff' } },
        }}
      />

      <Routes>
        {/* ─── Auth ─────────────────────────────────────────────────────── */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<RequireGuest><Login /></RequireGuest>} />
          <Route path="/register" element={<RequireGuest><Register /></RequireGuest>} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        {/* ─── Buyer / Public ───────────────────────────────────────────── */}
        <Route element={<BuyerLayout />}>
          <Route index element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<RequireAuth roles={['BUYER']}><Checkout /></RequireAuth>} />
          <Route path="/order-success" element={<RequireAuth><OrderSuccess /></RequireAuth>} />
          <Route path="/orders" element={<RequireAuth roles={['BUYER']}><BuyerOrders /></RequireAuth>} />
          <Route path="/orders/:id" element={<RequireAuth><BuyerOrderDetail /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
        </Route>

        {/* ─── Vendor ───────────────────────────────────────────────────── */}
        <Route path="/vendor" element={<RequireAuth roles={['VENDOR', 'ADMIN']}><VendorLayout /></RequireAuth>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<VendorDashboard />} />
          <Route path="onboarding" element={<VendorOnboarding />} />
          <Route path="products" element={<VendorProducts />} />
          <Route path="products/new" element={<VendorProductForm />} />
          <Route path="products/:id/edit" element={<VendorProductForm />} />
          <Route path="orders" element={<VendorOrders />} />
          <Route path="orders/:id" element={<VendorOrderDetail />} />
          <Route path="payouts" element={<VendorPayouts />} />
        </Route>

        {/* ─── Admin ────────────────────────────────────────────────────── */}
        <Route path="/admin" element={<RequireAuth roles={['ADMIN']}><AdminLayout /></RequireAuth>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="vendors" element={<AdminVendors />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="disputes" element={<AdminDisputes />} />
          <Route path="payouts" element={<AdminPayouts />} />
          <Route path="transactions" element={<AdminTransactions />} />
        </Route>

        {/* ─── 404 ──────────────────────────────────────────────────────── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
