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
  Flag,
  Tag,
} from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { getRestaurantBanner, getDishImage } from '../utils/foodImages';
import ItemCustomizationModal from '../components/ItemCustomizationModal';

function DishThumb({ item, restaurant }) {
  const [imgError, setImgError] = useState(false);
  const src = getDishImage(item, restaurant);
  if (!src || imgError) {
    return (
      <div className="flex h-full w-full items-center justify-center text-orange-300">
        <Utensils className="h-8 w-8" />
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

export default function RestaurantPage() {
  const { slug } = useParams();
  const { addItem } = useCart();
  const { t } = useLanguage();
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState(null);
  const [bannerError, setBannerError] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [coupons, setCoupons] = useState([]);

  useEffect(() => {
    setLoading(true);
    setError('');
    setBannerError(false);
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

    api
      .get(`/restaurants/${slug}/coupons`)
      .then((res) => setCoupons(Array.isArray(res.data?.data) ? res.data.data : []))
      .catch(() => setCoupons([]));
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
          {t('back_to_restaurants')}
        </Link>
      </div>
    );
  }

  const handleModalAdd = ({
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
  };

  const bannerSrc = getRestaurantBanner(restaurant);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Link
        to="/"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-orange-600"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('browse_all_restaurants')}
      </Link>

      {/* Super Admin Approved Restaurant Advertisements */}
      {Array.isArray(restaurant.ads) && restaurant.ads.length > 0 && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          {restaurant.ads.map((ad) => (
            <div
              key={ad.id}
              className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-orange-700 to-orange-500 p-5 text-white shadow-sm"
            >
              {ad.image_url && (
                <img
                  src={ad.image_url}
                  alt={ad.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-25"
                />
              )}
              <div className="relative">
                {ad.badge_text && (
                  <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    {ad.badge_text}
                  </span>
                )}
                <h3 className="mt-1.5 text-base font-extrabold">{ad.title}</h3>
                {ad.subtitle && (
                  <p className="mt-1 text-xs text-white/90">{ad.subtitle}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Banner Card */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-48 w-full bg-gradient-to-br from-orange-500 to-amber-400 sm:h-64">
          {bannerSrc && !bannerError ? (
            <img
              src={bannerSrc}
              alt={restaurant.name}
              onError={() => setBannerError(true)}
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
                {t('zero_commission_partner')}
              </span>
            )}
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                restaurant.is_open
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-900/85 text-white'
              }`}
            >
              {restaurant.is_open ? t('open_now') : t('closed')}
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
              <Link
                to={`/profile?tab=reports&category=restaurant_issue&subject=${encodeURIComponent(`Report: ${restaurant.name}`)}`}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-700 transition hover:bg-rose-100"
              >
                <Flag className="h-3.5 w-3.5" />
                Report
              </Link>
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
                Rs. {Number(restaurant.delivery_fee).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {coupons.length > 0 && (
        <div className="mt-5 flex gap-3 overflow-x-auto pb-1">
          {coupons.map((c) => (
            <div key={c.id} className="flex shrink-0 items-center gap-3 rounded-2xl border border-dashed border-orange-300 bg-orange-50 px-4 py-2.5">
              <Tag className="h-4 w-4 text-orange-600" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-slate-900">{c.code}</span>
                  <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {c.discount_type === 'percentage' ? `${Number(c.discount_value)}% OFF` : c.discount_type === 'free_delivery' ? 'FREE DELIVERY' : `Rs. ${Number(c.discount_value)} OFF`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">{c.title} • Min Rs. {Number(c.min_order_amount || 0).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Category Jump Bar */}
      <div className="no-scrollbar sticky top-[61px] z-20 mt-6 flex gap-2 overflow-x-auto bg-slate-50/95 py-2 backdrop-blur">
        {(restaurant.menu_categories || []).map((cat) => (
          <a
            key={cat.id}
            href={`#cat-${cat.id}`}
            onClick={() => setActiveCategory(cat.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              activeCategory === cat.id
                ? 'bg-slate-900 text-white shadow-sm'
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
              {(cat.items || []).map((item) => {
                const hasOptions = (item.option_groups || []).length > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!restaurant.is_open}
                    onClick={() => setSelectedItem(item)}
                    className="group flex items-stretch justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-orange-300 hover:shadow-md disabled:opacity-60"
                  >
                    <div className="flex flex-1 flex-col">
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-orange-600">
                        {item.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {item.description}
                      </p>
                      <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                        <span className="text-sm font-extrabold text-orange-600">
                          {hasOptions ? 'from ' : ''}Rs. {Number(item.effective_price).toLocaleString()}
                        </span>
                        {item.discount_price && (
                          <>
                            <span className="text-xs text-slate-400 line-through">
                              Rs. {Number(item.price).toLocaleString()}
                            </span>
                            {item.discount_percent > 0 && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                -{item.discount_percent}%
                              </span>
                            )}
                          </>
                        )}
                        {hasOptions && (
                          <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-600">
                            {t('customizable')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-orange-50">
                      <DishThumb item={item} restaurant={restaurant} />
                      <span className="absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white text-orange-600 shadow-md transition group-hover:bg-orange-500 group-hover:text-white">
                        <Plus className="h-4 w-4 stroke-[2.5]" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Foodpanda-style Customization Modal */}
      <ItemCustomizationModal
        item={selectedItem}
        restaurant={restaurant}
        onClose={() => setSelectedItem(null)}
        onAdd={handleModalAdd}
      />
    </div>
  );
}
