import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  Clock,
  Bike,
  ShieldCheck,
  Plus,
  Utensils,
  MapPin,
} from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';

export default function RestaurantPage() {
  const { slug } = useParams();
  const { addItem } = useCart();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);
  const [notes, setNotes] = useState({});

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/restaurants/${slug}`)
      .then((res) => {
        const data = res.data?.data;
        setRestaurant(data);
        if (data?.menu_categories?.length > 0) {
          setActiveCategory(data.menu_categories[0].id);
        }
      })
      .catch(() => setError('Restaurant not found.'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="h-56 animate-pulse rounded-3xl bg-slate-200" />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-slate-900">{error || 'Restaurant unavailable'}</p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to restaurants
        </Link>
      </div>
    );
  }

  const handleAdd = (item) => {
    addItem(restaurant, item, 1, notes[item.id] || '');
    setNotes((prev) => ({ ...prev, [item.id]: '' }));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Link
        to="/"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-orange-600"
      >
        <ArrowLeft className="h-4 w-4" />
        All Restaurants
      </Link>

      {/* Banner Card */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-48 w-full bg-gradient-to-br from-orange-500 to-amber-400 sm:h-64">
          {restaurant.banner_url ? (
            <img
              src={restaurant.banner_url}
              alt={restaurant.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Utensils className="h-16 w-16 text-white/75" />
            </div>
          )}
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            {restaurant.is_zero_commission && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-emerald-700 shadow-sm">
                <ShieldCheck className="h-3.5 w-3.5" />
                0% Commission Partner
              </span>
            )}
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                restaurant.is_open
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-900/85 text-white'
              }`}
            >
              {restaurant.is_open ? 'Open Now' : 'Closed'}
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {restaurant.name}
              </h1>
              <p className="mt-1 text-sm font-medium text-orange-600">{restaurant.cuisine_type}</p>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">{restaurant.description}</p>
              {restaurant.primary_branch && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {restaurant.primary_branch.address}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-700">
              <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-2 text-amber-800">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {Number(restaurant.rating).toFixed(1)} ({restaurant.total_reviews})
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2">
                <Clock className="h-4 w-4 text-slate-500" />
                {restaurant.estimated_delivery_minutes} mins
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2">
                <Bike className="h-4 w-4 text-slate-500" />
                PKR {Number(restaurant.delivery_fee).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Jump Bar */}
      <div className="no-scrollbar sticky top-[61px] z-20 mt-6 flex gap-2 overflow-x-auto bg-slate-50/95 py-2 backdrop-blur">
        {(restaurant.menu_categories || []).map((cat) => (
          <a
            key={cat.id}
            href={`#cat-${cat.id}`}
            onClick={() => setActiveCategory(cat.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              activeCategory === cat.id
                ? 'bg-orange-500 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-orange-300'
            }`}
          >
            {cat.name}
          </a>
        ))}
      </div>

      {/* Menu Sections */}
      <div className="mt-4 space-y-8 pb-12">
        {(restaurant.menu_categories || []).map((cat) => (
          <section key={cat.id} id={`cat-${cat.id}`} className="scroll-mt-32">
            <h2 className="mb-3 text-xl font-bold text-slate-900">{cat.name}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(cat.items || []).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-orange-200"
                >
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <h3 className="text-base font-bold text-slate-900">{item.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {item.description}
                      </p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <span className="text-sm font-extrabold text-orange-600">
                          PKR {Number(item.effective_price).toLocaleString()}
                        </span>
                        {item.discount_price && (
                          <span className="text-xs text-slate-400 line-through">
                            PKR {Number(item.price).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-orange-50">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-orange-300">
                          <Utensils className="h-8 w-8" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                    <input
                      type="text"
                      value={notes[item.id] || ''}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      placeholder="Optional note (e.g., extra spicy, no onions)"
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-orange-400 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleAdd(item)}
                      disabled={!restaurant.is_open}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-orange-600 disabled:bg-slate-300"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
