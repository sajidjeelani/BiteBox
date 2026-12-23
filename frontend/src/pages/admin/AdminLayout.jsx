import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const SIDEBAR_GROUPS = [
  {
    title: 'Core',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/live-orders', label: 'Ezdash (Live Orders)', icon: Zap },
    ],
  },
  {
    title: 'Order Management',
    items: [
      { to: '/admin/live-orders?scope=all', label: 'All Orders', icon: ClipboardList },
    ],
  },
  {
    title: 'Restaurant & Food',
    items: [
      { to: '/admin/restaurants', label: 'Restaurants & Plans', icon: Store },
    ],
  },
  {
    title: 'Promotions Management',
    items: [
      { to: '/admin/ads', label: 'Advertisements', icon: Megaphone },
    ],
  },
  {
    title: 'Users & Fleet',
    items: [
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/drivers', label: 'Deliverymen / Drivers', icon: Bike },
    ],
  },
  {
    title: 'Employee Management',
    items: [
      { to: '/admin/admins', label: 'Admins & Permissions', icon: ShieldCheck },
    ],
  },
  {
    title: 'Business Settings',
    items: [
      { to: '/admin/settings', label: 'Business & Order Setup', icon: Settings },
    ],
  },
];

export default function AdminLayout() {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [storeStatus, setStoreStatus] = useState({ accepting_orders: true, close_reason: '' });

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    api
      .get('/store-status')
      .then((res) => setStoreStatus(res.data?.data || { accepting_orders: true, close_reason: '' }))
      .catch(() => {});
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-500">
        Loading Super Admin Portal...
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-orange-500" />
          <h1 className="text-lg font-extrabold text-slate-900">Super Admin Access Required</h1>
          <p className="mt-2 text-xs text-slate-600">
            Sign in with an administrator account (e.g. <strong>admin@bitebox.pk</strong>) to access this portal.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link to="/" className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700">
              Back Home
            </Link>
            <Link to="/login" className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const q = menuSearch.trim().toLowerCase();

  const sidebar = (
    <div className="flex h-full flex-col bg-[#1f2937] text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-4">
        <Link to="/admin" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-white">BiteBox</p>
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
          const items = group.items.filter((i) => !q || i.label.toLowerCase().includes(q));
          if (items.length === 0) return null;
          return (
            <div key={group.title}>
              <p className="mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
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
          <span>Customer Storefront</span>
        </Link>
        <Link
          to="/vendor"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <Store className="h-4 w-4" />
          <span>Vendor Portal</span>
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
          <span>Sign Out</span>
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
              <h2 className="text-sm font-extrabold text-slate-900">BiteBox Super Admin</h2>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                {user.name} ({user.email})
              </p>
            </div>
          </div>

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
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet context={{ storeStatus, setStoreStatus }} />
        </main>
      </div>
    </div>
  );
}
