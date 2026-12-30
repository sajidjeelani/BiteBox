import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  Megaphone,
  CreditCard,
  Settings,
  Store,
  LogOut,
  Menu,
  X,
  Power,
  ExternalLink,
  Bell,
  BellRing,
  Flag,
  Tag,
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

const GreenDotIcon = () => (
  <span className="relative flex h-3 w-3 shrink-0 items-center justify-center">
    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
  </span>
);

const NAV_ITEMS = [
  { to: '/vendor', labelKey: 'dashboard', icon: LayoutDashboard, end: true },
  { to: '/vendor/live-orders', labelKey: 'live_orders', icon: GreenDotIcon },
  { to: '/vendor/orders', labelKey: 'orders_invoices', icon: ClipboardList },
  { to: '/vendor/menu', labelKey: 'menu_options', icon: UtensilsCrossed },
  { to: '/vendor/coupons', labelKey: 'coupons_discounts', icon: Tag },
  { to: '/vendor/referrals', labelKey: 'referral_program', icon: Gift },
  { to: '/vendor/ads', labelKey: 'advertisements', icon: Megaphone },
  { to: '/vendor/payments', labelKey: 'payments_qr', icon: CreditCard },
  { to: '/vendor/reports', labelKey: 'reports_complaints', icon: Flag },
  { to: '/vendor/settings', labelKey: 'restaurant_profile', icon: Settings },
];

export default function VendorLayout() {
  const { user, logout, loading } = useAuth();
  const { settings, formatPrice } = useSettings();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [restaurant, setRestaurant] = useState(null);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());
  const [toasts, setToasts] = useState([]);
  const seenStatusesRef = useRef(null);

  useEffect(() => {
    const onAnyClick = () => unlockAudio();
    window.addEventListener('pointerdown', onAnyClick, { once: true });
    return () => window.removeEventListener('pointerdown', onAnyClick);
  }, []);

  // Poll for newly approved (confirmed) orders across all /vendor/* pages without refresh
  useEffect(() => {
    if (!user || user.role !== 'vendor') return undefined;

    let active = true;
    const poll = async () => {
      try {
        const res = await api.get('/vendor/orders');
        if (!active) return;
        const orders = res.data?.data?.orders || [];

        if (seenStatusesRef.current === null) {
          seenStatusesRef.current = new Map(orders.map((o) => [o.id, o.status]));
          return;
        }

        const newlyApproved = [];
        for (const o of orders) {
          const prevStatus = seenStatusesRef.current.get(o.id);
          // Alert when Super Admin dispatches an order ('ordered', shown to restaurant as Pending) or confirms it
          if (
            (o.status === 'ordered' && prevStatus !== 'ordered') ||
            (o.status === 'confirmed' && prevStatus !== 'confirmed')
          ) {
            newlyApproved.push(o);
          }
          seenStatusesRef.current.set(o.id, o.status);
        }

        if (newlyApproved.length > 0) {
          playOrderSoundOnce(newlyApproved.map((o) => o.id), 'vendor');
          window.dispatchEvent(new CustomEvent('bitebox:vendor-orders-updated'));

          newlyApproved.slice(0, 3).forEach((o) => {
            const title = `New Pending Order! #${o.order_number}`;
            const body = `${o.customer_name || 'Customer'} • ${formatPrice(o.total_amount || 0)} — Ready to prepare`;
            showWindowsNotification(title, body, () => navigate(`/vendor/orders/${o.id}`));
            const toastId = `${o.id}-${Date.now()}`;
            setToasts((prev) => [{ id: toastId, orderId: o.id, title, body }, ...prev].slice(0, 4));
            setTimeout(() => {
              setToasts((prev) => prev.filter((t) => t.id !== toastId));
            }, 10000);
          });
        }
      } catch {
        // silent background retry
      }
    };

    poll();
    const timer = setInterval(poll, 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user, navigate, formatPrice]);

  const handleEnableAlerts = async () => {
    const perm = await enableLiveAlerts();
    setNotifPerm(perm);
    playOrderSound('vendor');
    if (perm === 'granted') {
      showWindowsNotification('Kitchen Alerts Enabled', 'You will hear a bell and get Windows alerts when orders are approved.');
    }
  };

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'vendor') {
      setErrorMsg(
        user.role === 'admin'
          ? 'You are signed in as a Super Admin. Use the Admin Portal to manage restaurants, or sign out and log in with a restaurant vendor account.'
          : 'Vendor access required. Restaurants can only be registered from the Super Admin panel.'
      );
      return;
    }

    api
      .get('/vendor/restaurant')
      .then((res) => setRestaurant(res.data?.data || null))
      .catch((err) => {
        setErrorMsg(
          err.response?.data?.message ||
            'No restaurant is assigned to this account yet.'
        );
      });
  }, [user, loading, navigate]);

  const handleToggleOnline = async () => {
    if (!restaurant || togglingStatus) return;
    setTogglingStatus(true);
    try {
      const res = await api.patch('/vendor/restaurant/status', {
        is_open: !restaurant.is_open,
      });
      setRestaurant((prev) =>
        prev ? { ...prev, is_open: res.data?.data?.is_open } : prev
      );
    } finally {
      setTogglingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm font-semibold text-slate-500">Loading Vendor Portal...</div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-900">Vendor Portal Access</h1>
          <p className="mt-2 text-sm text-slate-600">{errorMsg}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Go to Admin Portal
              </Link>
            )}
            <Link
              to="/"
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Back to Home
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
              className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
            >
              Sign in as Vendor
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <Link to="/vendor" className="flex items-center gap-2.5">
          {settings.company_logo_url ? (
            <img
              src={settings.company_logo_url}
              alt={settings.company_name}
              className="h-9 max-w-[110px] rounded-lg bg-white object-contain px-1.5 py-0.5"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
              <Store className="h-5 w-5" />
            </span>
          )}
          <div>
            <p className="text-sm font-extrabold tracking-tight text-white">{settings.company_name || 'BiteBox'}</p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
              Restaurant Portal
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Restaurant Identity */}
      {restaurant && (
        <div className="mx-3 mt-4 rounded-xl border border-slate-800 bg-slate-800/60 p-3">
          <p className="truncate text-xs font-bold text-white">{restaurant.name}</p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            {restaurant.cuisine_type || 'Restaurant Partner'}
          </p>
          <div className="mt-2 flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                restaurant.is_open ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
            />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              {restaurant.is_open ? 'Online • Accepting Orders' : 'Offline • Closed'}
            </span>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="mt-4 flex-1 space-y-1 px-3">
        {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                isActive
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{t(labelKey)}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer Actions */}
      <div className="space-y-1 border-t border-slate-800 p-3">
        {restaurant?.slug && (
          <Link
            to={`/restaurants/${restaurant.slug}`}
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <ExternalLink className="h-4 w-4" />
            <span>{t('view_public_page')}</span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOut className="h-4 w-4" />
          <span>{t('sign_out')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebarContent}</div>
          <div
            className="flex-1 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {restaurant?.name || 'Restaurant Dashboard'}
              </h2>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Logged in as {user?.name} ({user?.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageToggle compact />

            <button
              type="button"
              onClick={handleEnableAlerts}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                notifPerm === 'granted'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
              }`}
              title="Enable sound & Windows desktop notifications for approved orders"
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

            {restaurant && (
              <button
                type="button"
                onClick={handleToggleOnline}
                disabled={togglingStatus}
                className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  restaurant.is_open
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                <span>{restaurant.is_open ? t('online') : t('offline')}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet context={{ restaurant, setRestaurant }} />
        </main>
      </div>

      {/* Floating In-App Approved Order Toasts */}
      {toasts.length > 0 && (
        <div className="fixed right-4 top-16 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-xl"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <BellRing className="h-4 w-4 animate-bounce" />
              </span>
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-extrabold text-slate-900">{t.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-600">{t.body}</p>
                <Link
                  to={`/vendor/orders/${t.orderId}`}
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  className="mt-1.5 inline-block text-[11px] font-bold text-emerald-700 hover:underline"
                >
                  Open Order →
                </Link>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
