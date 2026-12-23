import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { useLocation } from './hooks/useLocation';
import api from './services/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import CartConfirmModal from './components/CartConfirmModal';
import HomePage from './pages/HomePage';
import RestaurantPage from './pages/RestaurantPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import VendorLayout from './pages/vendor/VendorLayout';
import VendorDashboardPage from './pages/vendor/VendorDashboardPage';
import VendorOrdersPage from './pages/vendor/VendorOrdersPage';
import VendorOrderDetailPage from './pages/vendor/VendorOrderDetailPage';
import VendorMenuPage from './pages/vendor/VendorMenuPage';
import VendorAdsPage from './pages/vendor/VendorAdsPage';
import VendorPaymentsPage from './pages/vendor/VendorPaymentsPage';
import VendorSettingsPage from './pages/vendor/VendorSettingsPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminLiveOrdersPage from './pages/admin/AdminLiveOrdersPage';
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage';
import AdminRestaurantsPage from './pages/admin/AdminRestaurantsPage';
import AdminAdsPage from './pages/admin/AdminAdsPage';
import AdminDriversPage from './pages/admin/AdminDriversPage';
import AdminAdminsPage from './pages/admin/AdminAdminsPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

function CustomerLayout({ location, globalSearch, setGlobalSearch, children }) {
  const [storeStatus, setStoreStatus] = useState({ accepting_orders: true, close_reason: '' });

  useEffect(() => {
    let active = true;
    api
      .get('/store-status')
      .then((res) => {
        if (active && res.data?.data) {
          setStoreStatus(res.data.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {!storeStatus.accepting_orders && (
        <div
          role="alert"
          className="border-b border-red-200 bg-red-600 px-4 py-2.5 text-white shadow-sm"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2 text-center text-xs font-semibold sm:text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-100" />
            <span>
              <strong>Orders are temporarily paused:</strong>{' '}
              {storeStatus.close_reason || 'We are not accepting new orders right now. Please check back shortly.'}
            </span>
          </div>
        </div>
      )}
      <Navbar
        location={location}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
      />
      <CartDrawer />
      <CartConfirmModal />
      <main className="flex-1">{children}</main>
      <Footer location={location} />
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const [globalSearch, setGlobalSearch] = useState('');

  return (
    <Routes>
      {/* Super Admin Portal Routes (Dedicated Sidebar Layout) */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="live-orders" element={<AdminLiveOrdersPage />} />
        <Route path="orders/:id" element={<AdminOrderDetailPage />} />
        <Route path="restaurants" element={<AdminRestaurantsPage />} />
        <Route path="ads" element={<AdminAdsPage />} />
        <Route path="drivers" element={<AdminDriversPage />} />
        <Route path="admins" element={<AdminAdminsPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      {/* Vendor / Restaurant Portal Routes (Dedicated Sidebar Layout) */}
      <Route path="/vendor" element={<VendorLayout />}>
        <Route index element={<VendorDashboardPage />} />
        <Route path="orders" element={<VendorOrdersPage />} />
        <Route path="orders/:id" element={<VendorOrderDetailPage />} />
        <Route path="menu" element={<VendorMenuPage />} />
        <Route path="ads" element={<VendorAdsPage />} />
        <Route path="payments" element={<VendorPaymentsPage />} />
        <Route path="settings" element={<VendorSettingsPage />} />
      </Route>

      {/* Customer Storefront Routes */}
      <Route
        path="/"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <HomePage
              location={location}
              globalSearch={globalSearch}
              onGlobalSearchChange={setGlobalSearch}
            />
          </CustomerLayout>
        }
      />
      <Route
        path="/restaurants/:slug"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <RestaurantPage />
          </CustomerLayout>
        }
      />
      <Route
        path="/checkout"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <CheckoutPage location={location} />
          </CustomerLayout>
        }
      />
      <Route
        path="/login"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <LoginPage location={location} />
          </CustomerLayout>
        }
      />
      <Route
        path="/profile"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <ProfilePage location={location} />
          </CustomerLayout>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
