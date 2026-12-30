import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SettingsProvider, useSettings } from './context/SettingsContext';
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
import SearchResultsPage from './pages/SearchResultsPage';
import VendorLayout from './pages/vendor/VendorLayout';
import VendorDashboardPage from './pages/vendor/VendorDashboardPage';
import VendorLiveOrdersPage from './pages/vendor/VendorLiveOrdersPage';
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
import AdminPackagesPage from './pages/admin/AdminPackagesPage';
import AdminCashCollectionPage from './pages/admin/AdminCashCollectionPage';
import AdminAdsPage from './pages/admin/AdminAdsPage';
import AdminDriversPage from './pages/admin/AdminDriversPage';
import AdminAdminsPage from './pages/admin/AdminAdminsPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminDriverRequestsPage from './pages/admin/AdminDriverRequestsPage';
import AdminDriverChangeRequestsPage from './pages/admin/AdminDriverChangeRequestsPage';
import AdminAddDriverPage from './pages/admin/AdminAddDriverPage';
import AdminDriverDetailPage from './pages/admin/AdminDriverDetailPage';
import AdminDriverReviewsPage from './pages/admin/AdminDriverReviewsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import DriverLayout from './pages/driver/DriverLayout';
import DriverDashboardPage from './pages/driver/DriverDashboardPage';
import DriverOrdersPage from './pages/driver/DriverOrdersPage';
import DriverOrderDetailPage from './pages/driver/DriverOrderDetailPage';
import DriverReviewsPage from './pages/driver/DriverReviewsPage';
import DriverProfilePage from './pages/driver/DriverProfilePage';
import DriverPaymentsPage from './pages/driver/DriverPaymentsPage';
import DriverReportsPage from './pages/driver/DriverReportsPage';
import VendorReportsPage from './pages/vendor/VendorReportsPage';
import BecomeRiderPage from './pages/BecomeRiderPage';
import PackagesPage from './pages/PackagesPage';
import AdminSubscriptionRequestsPage from './pages/admin/AdminSubscriptionRequestsPage';
import WebPortalLockedPage from './pages/WebPortalLockedPage';
import AdminCitiesPage from './pages/admin/AdminCitiesPage';
import AdminCouponsPage from './pages/admin/AdminCouponsPage';
import AdminFreeDeliveryPage from './pages/admin/AdminFreeDeliveryPage';
import AdminReferralsPage from './pages/admin/AdminReferralsPage';
import VendorCouponsPage from './pages/vendor/VendorCouponsPage';
import VendorReferralsPage from './pages/vendor/VendorReferralsPage';
import DriverReferralsPage from './pages/driver/DriverReferralsPage';
import ReferralProgramPage from './pages/ReferralProgramPage';
import ReferralRedirectPage from './pages/ReferralRedirectPage';
import CustomerReferralsPage from './pages/CustomerReferralsPage';
import CityUnavailablePage from './pages/CityUnavailablePage';

function CustomerLayout({ location, globalSearch, setGlobalSearch, children }) {
  const { settings } = useSettings();
  const [storeStatus, setStoreStatus] = useState({ accepting_orders: true, close_reason: '' });
  const [cookiesDismissed, setCookiesDismissed] = useState(() => {
    try {
      return localStorage.getItem('bb_cookies_accepted') === '1';
    } catch {
      return false;
    }
  });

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
      <main className="flex-1">
        {location?.serviceUnavailable ? (
          <CityUnavailablePage
            cities={location.cities}
            message={location.serviceUnavailable.message}
            onSelectCity={location.selectCityById}
            onRetryLocation={location.detectLocation}
            detecting={location.detecting}
          />
        ) : (
          children
        )}
      </main>
      <Footer location={location} />
      {settings.cookies_enabled && !cookiesDismissed && (
        <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700 shadow-lg">
          <p className="flex-1 leading-relaxed">{settings.cookies_text}</p>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.setItem('bb_cookies_accepted', '1');
              } catch {}
              setCookiesDismissed(true);
            }}
            className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            Yes, Accept
          </button>
        </div>
      )}
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const [globalSearch, setGlobalSearch] = useState('');
  const [portalLock, setPortalLock] = useState(null);

  useEffect(() => {
    const onLocked = (e) => {
      setPortalLock({
        packageName: e.detail?.package || 'Basic',
        message: e.detail?.message || '',
      });
    };
    const onUnauthorized = () => setPortalLock(null);
    window.addEventListener('bitebox:portal-locked', onLocked);
    window.addEventListener('bitebox:unauthorized', onUnauthorized);
    return () => {
      window.removeEventListener('bitebox:portal-locked', onLocked);
      window.removeEventListener('bitebox:unauthorized', onUnauthorized);
    };
  }, []);

  if (portalLock) {
    return (
      <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
        <WebPortalLockedPage
          packageName={portalLock.packageName}
          message={portalLock.message}
          onClear={() => setPortalLock(null)}
        />
      </CustomerLayout>
    );
  }

  return (
    <Routes>
      {/* Super Admin Portal Routes (Dedicated Sidebar Layout) */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="live-orders" element={<AdminLiveOrdersPage />} />
        <Route path="orders/:id" element={<AdminOrderDetailPage />} />
        <Route path="restaurants" element={<AdminRestaurantsPage />} />
        <Route path="packages" element={<AdminPackagesPage />} />
        <Route path="subscription-requests" element={<AdminSubscriptionRequestsPage />} />
        <Route path="ads" element={<AdminAdsPage />} />
        <Route path="coupons" element={<AdminCouponsPage />} />
        <Route path="free-delivery" element={<AdminFreeDeliveryPage />} />
        <Route path="referrals" element={<AdminReferralsPage />} />
        <Route path="drivers" element={<AdminDriversPage />} />
        <Route path="drivers/requests" element={<AdminDriverRequestsPage />} />
        <Route path="drivers/change-requests" element={<AdminDriverChangeRequestsPage />} />
        <Route path="drivers/new" element={<AdminAddDriverPage />} />
        <Route path="drivers/reviews" element={<AdminDriverReviewsPage />} />
        <Route path="drivers/:id" element={<AdminDriverDetailPage />} />
        <Route path="cash-collections" element={<AdminCashCollectionPage />} />
        <Route path="admins" element={<AdminAdminsPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="cities" element={<AdminCitiesPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      {/* Vendor / Restaurant Portal Routes (Dedicated Sidebar Layout) */}
      <Route path="/vendor" element={<VendorLayout />}>
        <Route index element={<VendorDashboardPage />} />
        <Route path="live-orders" element={<VendorLiveOrdersPage />} />
        <Route path="orders" element={<VendorOrdersPage />} />
        <Route path="orders/:id" element={<VendorOrderDetailPage />} />
        <Route path="menu" element={<VendorMenuPage />} />
        <Route path="coupons" element={<VendorCouponsPage />} />
        <Route path="referrals" element={<VendorReferralsPage />} />
        <Route path="ads" element={<VendorAdsPage />} />
        <Route path="payments" element={<VendorPaymentsPage />} />
        <Route path="reports" element={<VendorReportsPage />} />
        <Route path="settings" element={<VendorSettingsPage />} />
      </Route>

      {/* Driver / Rider Portal Routes (Dedicated Sidebar Layout, Strictly Rider Only) */}
      <Route path="/driver" element={<DriverLayout />}>
        <Route index element={<DriverDashboardPage />} />
        <Route path="orders" element={<DriverOrdersPage />} />
        <Route path="orders/:id" element={<DriverOrderDetailPage />} />
        <Route path="reviews" element={<DriverReviewsPage />} />
        <Route path="payments" element={<DriverPaymentsPage />} />
        <Route path="reports" element={<DriverReportsPage />} />
        <Route path="referrals" element={<DriverReferralsPage />} />
        <Route path="profile" element={<DriverProfilePage />} />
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
      <Route
        path="/become-a-rider"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <BecomeRiderPage />
          </CustomerLayout>
        }
      />
      <Route
        path="/packages"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <PackagesPage />
          </CustomerLayout>
        }
      />
      <Route
        path="/referral-program"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <ReferralProgramPage />
          </CustomerLayout>
        }
      />
      <Route
        path="/referrals"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <CustomerReferralsPage />
          </CustomerLayout>
        }
      />
      <Route
        path="/ref/:code"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <ReferralRedirectPage />
          </CustomerLayout>
        }
      />
      <Route
        path="/portal-locked"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <WebPortalLockedPage />
          </CustomerLayout>
        }
      />
      <Route
        path="/search"
        element={
          <CustomerLayout location={location} globalSearch={globalSearch} setGlobalSearch={setGlobalSearch}>
            <SearchResultsPage location={location} />
          </CustomerLayout>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <AuthProvider>
          <CartProvider>
            <AppShell />
          </CartProvider>
        </AuthProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}
