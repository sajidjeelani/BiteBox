import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Bike,
  History,
  Star,
  UserCheck,
  CreditCard,
  LogOut,
  Menu,
  X,
  Power,
  Bell,
  BellRing,
  ShieldAlert,
  Flag,
  Gift,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useLanguage } from '../../context/LanguageContext';
import LanguageToggle from '../../components/LanguageToggle';
import api from '../../services/api';
import {
  enableLiveAlerts,
  getNotificationPermission,
  playOrderSound,
  playOrderSoundOnce,
  showWindowsNotification,
  unlockAudio,
} from '../../utils/liveAlerts';

const NAV_ITEMS = [
  { to: '/driver', labelKey: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/driver/orders', labelKey: 'active_deliveries', icon: Bike, matchKey: 'active' },
  { to: '/driver/orders?scope=history', labelKey: 'order_history', icon: History, matchKey: 'history' },
  { to: '/driver/reviews', labelKey: 'my_reviews', icon: Star },
  { to: '/driver/payments', labelKey: 'payments_qr', icon: CreditCard },
  { to: '/driver/reports', labelKey: 'reports_complaints', icon: Flag },
  { to: '/driver/referrals', labelKey: 'referral_program', icon: Gift },
  { to: '/driver/profile', labelKey: 'profile_package', icon: UserCheck },
];

export default function DriverLayout() {
  const { user, logout, loading } = useAuth();
  const { settings, formatPrice } = useSettings();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(Boolean(user?.is_online));
  const [toggling, setToggling] = useState(false);
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());
  const [toasts, setToasts] = useState([]);
  const seenIdsRef = useRef(null);

  useEffect(() => {
    const onAnyClick = () => unlockAudio();
    window.addEventListener('pointerdown', onAnyClick, { once: true });
    return () => window.removeEventListener('pointerdown', onAnyClick);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate('/login?redirect=/driver');
      return;
    }
    if (user.role !== 'rider') return;

    api
      .get('/driver/dashboard')
      .then((res) => {
        setIsOnline(Boolean(res.data?.data?.driver?.is_online));
      })
      .catch(() => {});
  }, [user, loading, navigate]);

  // Poll every 4s for newly assigned deliveries with once-only sound + Windows notification
  useEffect(() => {
    if (loading || !user || user.role !== 'rider') return;

    const poll = async () => {
      try {
        const res = await api.get('/driver/orders', { params: { scope: 'active' } });
        const orders = res.data?.data || [];
        const currentIds = new Set(orders.map((o) => o.id));

        if (seenIdsRef.current === null) {
          seenIdsRef.current = currentIds;
          return;
        }

        const newlyAssigned = orders.filter((o) => !seenIdsRef.current.has(o.id));
        if (newlyAssigned.length > 0) {
          window.dispatchEvent(new CustomEvent('bitebox:driver-orders-updated'));
          if (isOnline) {
            newlyAssigned.forEach((o) => {
              if (playOrderSoundOnce([o.id], 'driver')) {
                showWindowsNotification(
                  `New Delivery Assigned: ${o.order_number}`,
                  `Pickup: ${o.restaurant?.name || 'Restaurant'} • Total: ${formatPrice(o.total_amount)}`,
                  () => navigate(`/driver/orders/${o.id}`)
                );
                const toastId = `${o.id}-${Date.now()}`;
                setToasts((prev) => [
                  {
                    id: toastId,
                    orderId: o.id,
                    orderNumber: o.order_number,
                    restaurant: o.restaurant?.name || 'Restaurant',
                    total: o.total_amount,
                  },
                  ...prev.slice(0, 2),
                ]);
                setTimeout(() => {
                  setToasts((prev) => prev.filter((t) => t.id !== toastId));
                }, 8000);
              }
            });
          }
        }

        seenIdsRef.current = currentIds;
      } catch {
        // Silent retry on next interval
      }
    };

    poll();
    const timer = setInterval(poll, 4000);
    return () => clearInterval(timer);
  }, [user, loading, isOnline, formatPrice]);

  const handleEnableAlerts = async () => {
    const perm = await enableLiveAlerts();
    setNotifPerm(perm);
    playOrderSound('driver');
  };

  const handleToggleOnline = async () => {
    setToggling(true);
    try {
      const res = await api.patch('/driver/toggle-online');
      setIsOnline(Boolean(res.data?.data?.is_online));
    } finally {
      setToggling(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-semibold text-slate-500">
        Loading driver portal...
      </div>
    );
  }

  // Strict account isolation: only riders can access /driver
  if (user && user.role !== 'rider') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-3 text-lg font-extrabold text-slate-900">Driver Access Only</h1>
          <p className="mt-1.5 text-xs text-slate-600">
            This portal is strictly restricted to registered delivery driver accounts. Please sign in with a rider account.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link
              to="/"
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Back to Home
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-900 text-slate-200 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <Link to="/driver" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
              <Bike className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-extrabold text-white">
                {settings.company_name || 'BiteBox'}
              </span>
              <span className="block text-[9px] font-bold uppercase tracking-wider text-orange-400">
                Driver Portal
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end, matchKey }) => {
            const currentScope = new URLSearchParams(location.search).get('scope');
            const isOrdersPath = location.pathname === '/driver/orders';
            const customActive = matchKey === 'active'
              ? isOrdersPath && currentScope !== 'delivered' && currentScope !== 'cancelled'
              : matchKey === 'history'
              ? isOrdersPath && (currentScope === 'delivered' || currentScope === 'cancelled')
              : undefined;

            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => {
                  const active = customActive !== undefined ? customActive : isActive;
                  return `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                    active
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`;
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{t(labelKey)}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>{t('sign_out')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="leading-tight">
              <p className="text-sm font-extrabold text-slate-900">{user?.name || 'Driver'}</p>
              <p className="text-[11px] text-slate-500">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageToggle compact />

            <button
              type="button"
              onClick={handleEnableAlerts}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                notifPerm === 'granted'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
              }`}
            >
              {notifPerm === 'granted' ? (
                <BellRing className="h-3.5 w-3.5" />
              ) : (
                <Bell className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {notifPerm === 'granted' ? t('alerts_on') : t('enable_alerts')}
              </span>
            </button>

            <button
              type="button"
              disabled={toggling}
              onClick={handleToggleOnline}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold text-white transition disabled:opacity-60 ${
                isOnline ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-500 hover:bg-slate-600'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              <span>{isOnline ? t('online').toUpperCase() : t('offline').toUpperCase()}</span>
            </button>
          </div>
        </header>

        {/* Live Assigned Order Toast Stack */}
        {toasts.length > 0 && (
          <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
            {toasts.map((t) => (
              <Link
                key={t.id}
                to={`/driver/orders/${t.orderId}`}
                className="flex items-center gap-3 rounded-2xl border border-orange-200 bg-white px-4 py-3 shadow-xl hover:bg-orange-50"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white">
                  <Bike className="h-4 w-4" />
                </span>
                <div className="text-xs">
                  <p className="font-extrabold text-slate-900">New Delivery: {t.orderNumber}</p>
                  <p className="text-slate-500">
                    {t.restaurant} • {formatPrice(t.total)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
