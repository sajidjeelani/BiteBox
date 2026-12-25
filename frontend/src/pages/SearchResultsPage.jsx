import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Plus, Star, Clock, Utensils } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useLanguage } from '../context/LanguageContext';
import RestaurantCard from '../components/RestaurantCard';
import ItemCustomizationModal from '../components/ItemCustomizationModal';
import { getDishImage } from '../utils/foodImages';

function SearchDishThumb({ item, restaurant }) {
  const [imgError, setImgError] = useState(false);
  const src = getDishImage(item, restaurant);
  if (!src || imgError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-orange-500 to-amber-400">
        <Utensils className="h-8 w-8 text-white/80" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={item.name}
      onError={() => setImgError(true)}
      className="h-full w-full object-cover"
    />
  );
}

export default function SearchResultsPage({ location }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim();
  const [draft, setDraft] = useState(query);
  const [items, setItems] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDish, setSelectedDish] = useState(null);
  const { addItem } = useCart();
  const { formatPrice } = useSettings();
  const { t } = useLanguage();

  useEffect(() => {
    setDraft(query);
  }, [query]);

  useEffect(() => {
    if (!query) {
      setItems([]);
      setRestaurants([]);
      return;
    }

    let active = true;
    setLoading(true);
    api
      .get('/search', {
        params: {
          q: query,
          city_id: location?.selectedCity?.id || undefined,
          limit: 100,
        },
      })
      .then((res) => {
        if (!active) return;
        setItems(res.data?.data?.items || []);
        setRestaurants(res.data?.data?.restaurants || []);
      })
      .catch(() => {
        if (!active) return;
        setItems([]);
        setRestaurants([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, location?.selectedCity?.id]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = draft.trim();
    if (next) {
      setSearchParams({ q: next });
    }
  };

  const handleItemAdd = (item) => {
    if (!item.restaurant) return;
    if ((item.option_groups || []).length > 0) {
      setSelectedDish({ item, restaurant: item.restaurant });
    } else {
      addItem(item.restaurant, item, 1, '');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-1 items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 focus-within:border-orange-400 focus-within:bg-white">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t('search_results_placeholder')}
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
          >
            <Search className="h-4 w-4" />
            {t('search')}
          </button>
        </form>
        {query && (
          <p className="mt-3 text-xs text-slate-500">
            {t('showing_results_for')} <strong className="text-slate-900">&ldquo;{query}&rdquo;</strong> —{' '}
            <strong>{items.length}</strong> &amp; <strong>{restaurants.length}</strong> {t('restaurant_plural')}
          </p>
        )}
      </div>

      {loading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      )}

      {!loading && query && items.length === 0 && restaurants.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-bold text-slate-900">{t('no_results_found')} &ldquo;{query}&rdquo;</p>
          <p className="mt-1 text-xs text-slate-500">{t('try_searching_hint')}</p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-full bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600"
          >
            {t('browse_all_restaurants')}
          </Link>
        </div>
      )}

      {/* Matching Food Items */}
      {!loading && items.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">{t('matching_dishes')} ({items.length})</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const rest = item.restaurant;
              const isOpen = rest?.is_open ?? true;
              return (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-orange-300 hover:shadow-md"
                >
                  <div className="relative h-36 overflow-hidden">
                    <SearchDishThumb item={item} restaurant={rest} />
                    {rest?.estimated_delivery_minutes && (
                      <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Clock className="h-2.5 w-2.5 text-amber-400" />
                        {rest.estimated_delivery_minutes} min
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <Link
                        to={rest?.slug ? `/restaurants/${rest.slug}` : '#'}
                        className="truncate font-bold text-orange-600 hover:underline"
                      >
                        {rest?.name}
                      </Link>
                      {rest?.rating && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-slate-700">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {Number(rest.rating).toFixed(1)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 line-clamp-1 text-sm font-extrabold text-slate-900">{item.name}</h3>
                    {item.description && (
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{item.description}</p>
                    )}
                    <div className="mt-auto mt-3 flex items-end justify-between border-t border-slate-100 pt-3">
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{t('menu_price')}</p>
                        <p className="text-sm font-extrabold text-slate-900">
                          {formatPrice(item.effective_price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!isOpen}
                        onClick={() => handleItemAdd(item)}
                        className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-600 disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t('add')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Matching Restaurants */}
      {!loading && restaurants.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-slate-900">
            {t('matching_restaurants')} ({restaurants.length})
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((rest, idx) => (
              <RestaurantCard key={rest.id} restaurant={rest} index={idx} />
            ))}
          </div>
        </section>
      )}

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
    </div>
  );
}
