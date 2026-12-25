import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  User,
  LogOut,
  Box,
  Search,
  Plus,
  Utensils,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageToggle from './LanguageToggle';
import AreaSelector from './AreaSelector';
import ItemCustomizationModal from './ItemCustomizationModal';
import { getDishImage } from '../utils/foodImages';

function SuggestionThumb({ item, restaurant }) {
  const [imgError, setImgError] = useState(false);
  const img = getDishImage(item, restaurant);
  if (!img || imgError) {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow-xs">
        <Utensils className="h-4 w-4" />
      </span>
    );
  }
  return (
    <img
      src={img}
      alt={item.name}
      onError={() => setImgError(true)}
      className="h-10 w-10 shrink-0 rounded-lg border border-slate-100 object-cover"
    />
  );
}

export default function Navbar({ location, globalSearch = '', onGlobalSearchChange }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount, setIsDrawerOpen, addItem } = useCart();
  const { settings, formatPrice } = useSettings();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const cityName = location.selectedCity?.name || 'Sukkur';
  const searchBoxRef = useRef(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedDish, setSelectedDish] = useState(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const q = globalSearch.trim();
    if (q.length < 1) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    let active = true;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/search', {
          params: {
            q,
            city_id: location?.selectedCity?.id || undefined,
            limit: 15,
          },
        });
        if (active) setSuggestions(res.data?.data?.items || []);
      } catch {
        if (active) setSuggestions([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [globalSearch, location?.selectedCity?.id]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const goToSearchPage = () => {
    const q = globalSearch.trim();
    if (!q) return;
    setDropdownOpen(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      goToSearchPage();
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    }
  };

  const handleSelectSuggestion = (item) => {
    setDropdownOpen(false);
    if (!item.restaurant) return;
    if ((item.option_groups || []).length > 0) {
      setSelectedDish({ item, restaurant: item.restaurant });
    } else {
      addItem(item.restaurant, item, 1, '');
    }
  };

  return (
    <>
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

          {/* Global Food Search Pill + Clickable Search Button + Live Autocomplete */}
          <div ref={searchBoxRef} className="relative hidden min-w-0 max-w-md flex-1 lg:block">
            <div className="flex min-w-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 pl-3.5 pr-1 py-1 focus-within:border-orange-400 focus-within:bg-white">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  onGlobalSearchChange?.(e.target.value);
                  setDropdownOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={t('search_placeholder')}
                className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 outline-none py-1"
              />
              <button
                type="button"
                onClick={goToSearchPage}
                className="shrink-0 rounded-full bg-orange-500 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-orange-600"
              >
                {t('search')}
              </button>
            </div>

            {/* Autocomplete Dropdown */}
            {dropdownOpen && globalSearch.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                {searching && (
                  <p className="px-4 py-3 text-xs text-slate-400">Searching available food...</p>
                )}

                {!searching && suggestions.length === 0 && (
                  <div className="px-4 py-3 text-xs text-slate-500">
                    No matching dishes found for &ldquo;{globalSearch.trim()}&rdquo;.
                  </div>
                )}

                {!searching && suggestions.length > 0 && (
                  <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {suggestions.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectSuggestion(item)}
                          className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-orange-50/70"
                        >
                          <SuggestionThumb item={item} restaurant={item.restaurant} />
                          <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-extrabold text-slate-900">{item.name}</p>
                              <p className="truncate text-[10px] text-slate-500">
                                {item.restaurant?.name}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-xs font-extrabold text-slate-900">
                                {formatPrice(item.effective_price)}
                              </p>
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-orange-600">
                                <Plus className="h-3 w-3" /> Add
                              </span>
                            </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  onClick={goToSearchPage}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-bold text-orange-600 hover:bg-orange-50"
                >
                  <Search className="h-3.5 w-3.5" />
                  See all results for &ldquo;{globalSearch.trim()}&rdquo;
                </button>
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-2">
            <LanguageToggle compact />

            {isAuthenticated && user?.role === 'admin' && (
              <Link
                to="/admin"
                className="hidden items-center gap-1.5 rounded-full border border-slate-300 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800 sm:inline-flex"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {t('admin_portal')}
              </Link>
            )}

            {isAuthenticated && user?.role === 'vendor' && (
              <Link
                to="/vendor"
                className="hidden items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 transition hover:bg-orange-100 sm:inline-flex"
              >
                <span className="h-2 w-2 rounded-full bg-orange-500" />
                {t('vendor_portal')}
              </Link>
            )}

            {isAuthenticated && user?.role === 'rider' && (
              <Link
                to="/driver"
                className="hidden items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100 sm:inline-flex"
              >
                <span className="h-2 w-2 rounded-full bg-sky-500" />
                {t('driver_portal')}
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
                {t('sign_in')}
              </Link>
            )}

            {/* Solid Charcoal Cart Pill */}
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="flex items-center gap-2 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
            >
              <ShoppingBag className="h-4 w-4 text-orange-500" />
              <span className="hidden sm:inline">{t('cart')}</span>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-orange-500 px-1.5 text-[11px] font-bold text-white">
                {itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Food Customization Modal when picking an item with options from autocomplete */}
      <ItemCustomizationModal
        item={selectedDish?.item || null}
        restaurant={selectedDish?.restaurant || null}
        onClose={() => setSelectedDish(null)}
        onAdd={({
          restaurant: targetRest,
          item,
          quantity,
          specialInstructions,
          selectedOptions,
          unavailableAction,
          unitPrice,
        }) => {
          addItem(targetRest, item, quantity, specialInstructions, {
            selectedOptions,
            unavailableAction,
            unitPrice,
          });
        }}
      />
    </>
  );
}
