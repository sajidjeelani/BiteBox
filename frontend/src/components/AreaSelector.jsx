import { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  ChevronDown,
  Search,
  Check,
  LocateFixed,
  Navigation,
  Loader2,
  Hospital,
  GraduationCap,
  Store,
  Utensils,
} from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';

function PlaceIcon({ category }) {
  switch (category) {
    case 'hospital':
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
          <Hospital className="h-3.5 w-3.5" />
        </span>
      );
    case 'school':
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <GraduationCap className="h-3.5 w-3.5" />
        </span>
      );
    case 'shop':
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
          <Store className="h-3.5 w-3.5" />
        </span>
      );
    case 'food':
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
          <Utensils className="h-3.5 w-3.5" />
        </span>
      );
    default:
      return (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          <MapPin className="h-3.5 w-3.5" />
        </span>
      );
  }
}

export default function AreaSelector({ location }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  const cityName = location.selectedCity?.name || 'Sukkur';
  const defaultFee = Number(location.selectedCity?.default_delivery_fee || 80);
  const areas = location.areas || [];
  const detected = location.detectedLocation;

  const trimmedQuery = query.trim();
  const filtered = areas.filter((area) =>
    area.toLowerCase().includes(trimmedQuery.toLowerCase())
  );

  // Live debounced Sukkur-only autocomplete from backend proxy
  useEffect(() => {
    if (!open || trimmedQuery.length < 2) {
      setRemoteResults([]);
      setSearchingRemote(false);
      return undefined;
    }

    let active = true;
    setSearchingRemote(true);

    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/location/autocomplete', {
          params: { q: trimmedQuery },
        });
        if (active) {
          setRemoteResults(res.data?.data || []);
        }
      } catch {
        if (active) setRemoteResults([]);
      } finally {
        if (active) setSearchingRemote(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmedQuery, open]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setRemoteResults([]);
    }
  }, [open]);

  const handleSelect = (area) => {
    location.selectArea(area);
    setOpen(false);
  };

  const handleDetect = () => {
    location.detectLocation();
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative hidden md:block">
      {/* Trigger Pill */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 rounded-full border bg-white px-3.5 py-2 text-xs transition ${
          open
            ? 'border-orange-400 ring-4 ring-orange-100'
            : 'border-slate-200 shadow-xs hover:border-orange-300'
        }`}
      >
        {location.detecting ? (
          <LocateFixed className="h-4 w-4 shrink-0 animate-spin text-orange-500" />
        ) : detected && location.selectedArea === detected.name ? (
          <Navigation className="h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <MapPin className="h-4 w-4 shrink-0 text-orange-500" />
        )}
        <span className="text-slate-500">{t('delivering_to')}</span>
        <span className="max-w-[185px] truncate font-bold text-slate-900">
          {location.detecting
            ? t('finding_location')
            : location.selectedArea || `Military Road, ${cityName}`}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-orange-500' : ''
          }`}
        />
      </button>

      {/* Popover Menu */}
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2.5 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Active Cities Switcher */}
          {(location.cities || []).length > 0 && (
            <div className="border-b border-slate-100 bg-white px-3.5 py-2.5">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Available Cities
              </p>
              <div className="flex flex-wrap gap-1.5">
                {location.cities.map((c) => {
                  const active = location.selectedCity?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        location.selectCityById(c.id);
                        setOpen(false);
                      }}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                        active
                          ? 'bg-orange-500 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-orange-600'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Header + Search */}
          <div className="border-b border-slate-100 bg-slate-50/70 p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t('select_delivery_area')} ({cityName})
            </p>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">
              <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('search_area_placeholder')}
                className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 outline-none"
              />
              {searchingRemote && (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-orange-500" />
              )}
            </div>
          </div>

          {/* Detect Location Action */}
          <button
            type="button"
            onClick={handleDetect}
            disabled={location.detecting}
            className="flex w-full items-center gap-3 border-b border-slate-100 px-3.5 py-2.5 text-left transition hover:bg-orange-50/70"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
              <LocateFixed className={`h-4 w-4 ${location.detecting ? 'animate-spin' : ''}`} />
            </span>
            <div>
              <p className="text-xs font-bold text-orange-600">
                {location.detecting ? 'Finding your location...' : 'Use my current location'}
              </p>
              <p className="text-[11px] text-slate-500">
                Automatically select your nearest area
              </p>
            </div>
          </button>

          <div className="max-h-80 overflow-y-auto">
            {/* Live Autocomplete Results (Sukkur only) */}
            {remoteResults.length > 0 && (
              <div className="border-b border-slate-100 py-1.5">
                <p className="px-3.5 pb-1 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Suggested {cityName} Places
                </p>
                {remoteResults.map((place) => {
                  const isSelected = location.selectedArea === place.label;
                  return (
                    <button
                      key={place.place_id}
                      type="button"
                      onClick={() => handleSelect(place.label)}
                      className={`flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition ${
                        isSelected ? 'bg-orange-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PlaceIcon category={place.category} />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800">
                            {place.short_name}
                          </p>
                          <p className="truncate text-[10px] text-slate-400">
                            {place.subtitle || cityName}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-orange-500 stroke-[2.5]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Saved Current Location Entry (no raw lat/lng) */}
            {detected && (
              <button
                type="button"
                onClick={() => handleSelect(detected.name)}
                className={`flex w-full items-center justify-between gap-3 border-b border-slate-100 px-3.5 py-2.5 text-left transition ${
                  location.selectedArea === detected.name
                    ? 'bg-emerald-50/80'
                    : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                    <Navigation className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-emerald-700">
                      {detected.name}
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      {detected.subtitle || `${detected.area || cityName} • Detected`}
                    </p>
                  </div>
                </div>
                {location.selectedArea === detected.name && (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600 stroke-[2.5]" />
                )}
              </button>
            )}

            {/* Popular Sukkur Areas List */}
            <ul className="py-1.5">
              {filtered.length === 0 && remoteResults.length === 0 && !searchingRemote ? (
                <li className="px-3.5 py-3">
                  <p className="mb-2 text-center text-xs text-slate-500">
                    No listed place matched &ldquo;{trimmedQuery}&rdquo;
                  </p>
                  {trimmedQuery.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => handleSelect(`${trimmedQuery}, ${cityName}`)}
                      className="flex w-full items-center gap-2.5 rounded-xl border border-dashed border-orange-300 bg-orange-50/60 px-3 py-2 text-left transition hover:bg-orange-50"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-500 text-white">
                        <MapPin className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-orange-700">
                          Use &ldquo;{trimmedQuery}&rdquo;
                        </p>
                        <p className="text-[10px] text-orange-600/80">
                          Set custom delivery landmark in {cityName}
                        </p>
                      </div>
                    </button>
                  )}
                </li>
              ) : (
                filtered.map((area) => {
                  const isSelected = location.selectedArea === area;
                  const [shortName] = area.split(',');
                  return (
                    <li key={area}>
                      <button
                        type="button"
                        onClick={() => handleSelect(area)}
                        className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition ${
                          isSelected ? 'bg-orange-50/80' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              isSelected
                                ? 'bg-orange-500 text-white'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            <MapPin className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-xs font-bold ${
                                isSelected ? 'text-orange-700' : 'text-slate-800'
                              }`}
                            >
                              {shortName}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {cityName} • Rs. {defaultFee} delivery
                            </p>
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 text-orange-500 stroke-[2.5]" />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
