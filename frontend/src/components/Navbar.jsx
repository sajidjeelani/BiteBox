import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  User,
  LogOut,
  Box,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import AreaSelector from './AreaSelector';

export default function Navbar({ location, globalSearch = '', onGlobalSearchChange }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount, setIsDrawerOpen } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const cityName = location.selectedCity?.name || 'Sukkur';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      navigate('/');
      const el = document.getElementById('restaurants-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6 lg:gap-4">
        {/* Brand */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          {settings.company_logo_url ? (
            <img
              src={settings.company_logo_url}
              alt={settings.company_name}
              className="h-10 max-w-[140px] object-contain"
            />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
              <Box className="h-5 w-5 stroke-[2.5]" />
            </span>
          )}
          <div className="leading-tight">
            <span className="block text-xl font-extrabold tracking-tight text-slate-900">
              {settings.company_name || 'BiteBox'}
            </span>
            <span className="block text-[9px] font-bold uppercase tracking-wider text-emerald-600">
              {settings.company_tagline
                ? `${settings.company_tagline} • ${cityName}`
                : `0% Commission • ${cityName}`}
            </span>
          </div>
        </Link>

        {/* Custom Searchable Sukkur Area Dropdown */}
        <AreaSelector location={location} />

        {/* Global Search Pill */}
        <div className="hidden max-w-xs flex-1 items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 lg:flex">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => onGlobalSearchChange?.(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search Sajji, Biryani, Zinger..."
            className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 outline-none"
          />
        </div>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2">
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="hidden items-center gap-1.5 rounded-full border border-slate-300 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800 sm:inline-flex"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Admin Portal
            </Link>
          )}

          {user?.role === 'vendor' && (
            <Link
              to="/vendor"
              className="hidden items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 transition hover:bg-orange-100 sm:inline-flex"
            >
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Vendor Portal
            </Link>
          )}

          {(!user?.role || user?.role === 'customer') && (
            <Link
              to="/login"
              className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 xl:inline-flex"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Partner with Us (0% Commission)
            </Link>
          )}

          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:text-orange-600"
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{user?.name?.split(' ')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-orange-400 hover:text-orange-600"
            >
              Sign in
            </Link>
          )}

          {/* Solid Charcoal Cart Pill */}
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="flex items-center gap-2 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
          >
            <ShoppingBag className="h-4 w-4 text-orange-500" />
            <span className="hidden sm:inline">Cart</span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-orange-500 px-1.5 text-[11px] font-bold text-white">
              {itemCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
