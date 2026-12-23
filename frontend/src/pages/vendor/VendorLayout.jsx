import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const NAV_ITEMS = [
  { to: '/vendor', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/vendor/orders', label: 'Orders & Invoices', icon: ClipboardList },
  { to: '/vendor/menu', label: 'Menu & Options', icon: UtensilsCrossed },
  { to: '/vendor/ads', label: 'Advertisements', icon: Megaphone },
  { to: '/vendor/payments', label: 'Payments & QR', icon: CreditCard },
  { to: '/vendor/settings', label: 'Restaurant Profile', icon: Settings },
];

export default function VendorLayout() {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [restaurant, setRestaurant] = useState(null);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'vendor' && user.role !== 'admin') {
      setErrorMsg('Vendor or Admin access required. Restaurants can only be registered from the Super Admin panel.');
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
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to="/"
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Back to Home
            </Link>
            <Link
              to="/login"
              className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
            >
              Sign in as Vendor
            </Link>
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
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
            <Store className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-white">BiteBox</p>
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
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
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
            <span>{label}</span>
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
            <span>View Public Page</span>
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
          <span>Sign Out</span>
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
                <span>{restaurant.is_open ? 'Online' : 'Offline'}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet context={{ restaurant, setRestaurant }} />
        </main>
      </div>
    </div>
  );
}
