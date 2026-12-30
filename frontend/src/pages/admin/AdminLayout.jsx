import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  Store,
  Megaphone,
  Users,
  Bike,
  ShieldCheck,
  Settings,
  Search,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Power,
  Bell,
  BellRing,
  Package,
  Banknote,
  Flag,
  MapPin,
  Tag,
  Truck,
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

const SIDEBAR_GROUPS = [
  {
    titleKey: 'nav_core',
    items: [
      { to: '/admin', labelKey: 'dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/live-orders', labelKey: 'live_orders', icon: GreenDotIcon, matchKey: 'live' },
    ],
  },
  {
    titleKey: 'nav_order_mgmt',
    items: [
      { to: '/admin/live-orders?scope=all', labelKey: 'all_orders', icon: ClipboardList, matchKey: 'all' },
    ],
  },
  {
    titleKey: 'nav_restaurant_food',
    items: [
      { to: '/admin/restaurants', labelKey: 'restaurants_plans', icon: Store },
      { to: '/admin/packages', labelKey: 'packages', icon: Package },
      { to: '/admin/subscription-requests', labelKey: 'subscription_requests', icon: ClipboardList },
    ],
  },
  {
    titleKey: 'nav_promotions',
    items: [
      { to: '/admin/ads', labelKey: 'advertisements', icon: Megaphone },
      { to: '/admin/coupons', labelKey: 'coupons_promo', icon: Tag },
      { to: '/admin/free-delivery', labelKey: 'free_delivery_offers', icon: Truck },
      { to: '/admin/referrals', labelKey: 'referral_program', icon: Gift },
    ],
  },
  {
    titleKey: 'nav_users_fleet',
    items: [
      { to: '/admin/customers', labelKey: 'customers', icon: Users },
      { to: '/admin/reports', labelKey: 'reports_complaints', icon: Flag },
    ],
  },
  {
    titleKey: 'nav_deliveryman',
    items: [
      { to: '/admin/drivers/requests', labelKey: 'new_join_request', icon: Bike },
      { to: '/admin/drivers/change-requests', labelKey: 'change_requests', icon: Bike },
      { to: '/admin/drivers/new', labelKey: 'add_new_deliveryman', icon: Bike },
      { to: '/admin/drivers', labelKey: 'deliveryman_list', icon: Bike, end: true },
      { to: '/admin/drivers/reviews', labelKey: 'deliveryman_reviews', icon: Bike },
      { to: '/admin/cash-collections', labelKey: 'collect_cash', icon: Banknote },
    ],
  },
  {
    titleKey: 'nav_employee_mgmt',
    items: [
      { to: '/admin/admins', labelKey: 'admins_permissions', icon: ShieldCheck },
    ],
  },
  {
    titleKey: 'nav_business_settings',
    items: [
      { to: '/admin/cities', labelKey: 'cities_mgmt', icon: MapPin },
      { to: '/admin/settings', labelKey: 'business_setup', icon: Settings },
    ],
  },
];

export default function AdminLayout() {
  const { user, isAuthenticated, logout, loading } = useAuth();
  const { settings, formatPrice } = useSettings();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [storeStatus, setStoreStatus] = useState({ accepting_orders: true, close_reason: '' });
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
    if (!isAuthenticated || !user) {
      navigate('/login?redirect=/admin');
      return;
    }
    if (user.role !== 'admin') return;
    api
      .get('/store-status')
      .then((res) => setStoreStatus(res.data?.data || { accepting_orders: true, close_reason: '' }))
      .catch(() => {});
  }, [isAuthenticated, user, loading, navigate]);

  // Global real-time new order poller (works on every /admin/* page without refresh)
  useEffect(() => {
    if (!isAuthenticated || !user || user.role !== 'admin') return undefined;

    let active = true;
    const poll = async () => {
      try {
        const res = await api.get('/admin/live-orders', { params: { scope: 'today' } });
        if (!active) return;
        const orders = res.data?.data?.orders || [];
        const statusObj = res.data?.data?.store_status;
        if (statusObj) setStoreStatus(statusObj);

        if (seenIdsRef.current === null) {
          seenIdsRef.current = new Set(orders.map((o) => o.id));
          return;
        }

        const fresh = orders.filter((o) => !seenIdsRef.current.has(o.id));
        if (fresh.length > 0) {
          fresh.forEach((o) => seenIdsRef.current.add(o.id));
          playOrderSoundOnce(fresh.map((o) => o.id), 'admin');
          window.dispatchEvent(new CustomEvent('bitebox:admin-orders-updated'));

          fresh.slice(0, 3).forEach((o) => {
            const title = `New Order #${o.order_number}`;
            const body = `${o.restaurant_name || 'Restaurant'} • ${o.customer_name || 'Customer'} • ${formatPrice(o.total_amount || 0)}`;
            showWindowsNotification(title, body, () => navigate('/admin/live-orders'));
            const toastId = `${o.id}-${Date.now()}`;
            setToasts((prev) => [{ id: toastId, orderId: o.id, title, body }, ...prev].slice(0, 4));
            setTimeout(() => {
              setToasts((prev) => prev.filter((t) => t.id !== toastId));
            }, 9000);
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
    playOrderSound('admin');
    if (perm === 'granted') {
      showWindowsNotification('BiteBox Live Alerts Enabled', 'You will hear a chime and get Windows alerts for every new order.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-500">
        Loading Super Admin Portal...
      </div>
    );
  }

  if (!isAuthenticated || !user || user.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-orange-500" />
          <h1 className="text-lg font-extrabold text-slate-900">Super Admin Access Required</h1>
          <p className="mt-2 text-xs text-slate-600">
            Please sign in with an authorized administrator account to access this portal.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link to="/" className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700">
              Back Home
            </Link>
            <Link to="/login?redirect=/admin" className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const q = menuSearch.trim().toLowerCase();
  const isAllOrdersRoute = location.pathname === '/admin/live-orders' && location.search.includes('scope=all');

  const sidebar = (
    <div className="flex h-full flex-col bg-[#1f2937] text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-4">
        <Link to="/admin" className="flex items-center gap-2.5">
          {settings.company_logo_url ? (
            <img
              src={settings.company_logo_url}
              alt={settings.company_name}
              className="h-9 max-w-[120px] rounded-lg bg-white object-contain px-1.5 py-0.5"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
          )}
          <div>
            <p className="text-sm font-extrabold text-white">{settings.company_name || 'BiteBox'}</p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
              Super Admin
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Search Menu */}
      <div className="px-3 pt-3">
        <div className="flex items-center gap-2 rounded-xl border border-slate-600/70 bg-slate-800/80 px-3 py-2">
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <input
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            placeholder="Search Menu..."
            className="w-full bg-transparent text-xs text-white placeholder:text-slate-400 outline-none"
          />
        </div>
      </div>

      {/* Grouped Navigation */}
      <nav className="mt-3 flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {SIDEBAR_GROUPS.map((group) => {
          const groupTitle = t(group.titleKey);
          const items = group.items.filter(
            (i) => !q || t(i.labelKey).toLowerCase().includes(q)
          );
          if (items.length === 0) return null;
          return (
            <div key={group.titleKey}>
              <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {groupTitle}
              </p>
              <div className="space-y-0.5">
                {items.map(({ to, labelKey, icon: Icon, end, matchKey }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => {
                      let active = isActive;
                      if (matchKey === 'live') {
                        active = location.pathname === '/admin/live-orders' && !isAllOrdersRoute;
                      } else if (matchKey === 'all') {
                        active = isAllOrdersRoute;
                      }
                      return `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        active
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`;
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t(labelKey)}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-slate-700/70 p-3">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <ExternalLink className="h-4 w-4" />
          <span>{t('customer_storefront')}</span>
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          <span>{t('sign_out')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebar}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebar}</div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                {settings.company_name || 'BiteBox'} {t('super_admin')}
              </h2>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                {user.name} ({user.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageToggle />
            <button
              type="button"
              onClick={handleEnableAlerts}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                notifPerm === 'granted'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
              }`}
              title="Click to enable sound & Windows desktop notifications (and test sound)"
            >
              {notifPerm === 'granted' ? (
                <BellRing className="h-3.5 w-3.5" />
              ) : (
                <Bell className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {notifPerm === 'granted' ? 'Alerts ON' : 'Enable Alerts'}
              </span>
            </button>

            <Link
              to="/admin/live-orders"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${
                storeStatus.accepting_orders
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              <span>{storeStatus.accepting_orders ? 'Orders OPEN' : 'Orders CLOSED'}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet context={{ storeStatus, setStoreStatus }} />
        </main>
      </div>

      {/* Floating In-App New Order Toasts */}
      {toasts.length > 0 && (
        <div className="fixed right-4 top-16 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="flex items-start gap-2.5 rounded-2xl border border-orange-200 bg-white p-3.5 shadow-xl"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white">
                <BellRing className="h-4 w-4 animate-bounce" />
              </span>
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-extrabold text-slate-900">{t.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-600">{t.body}</p>
                <Link
                  to={`/admin/orders/${t.orderId}`}
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  className="mt-1.5 inline-block text-[11px] font-bold text-orange-600 hover:underline"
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
