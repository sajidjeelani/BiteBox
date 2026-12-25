import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Clock, Bike, Utensils, Check, ArrowRight, MapPin } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getRestaurantBanner } from '../utils/foodImages';

const BANNER_PALETTES = [
  'from-orange-500 via-orange-600 to-amber-500',
  'from-rose-500 via-orange-500 to-amber-400',
  'from-amber-500 via-orange-500 to-red-500',
  'from-emerald-600 via-teal-500 to-emerald-400',
  'from-slate-800 via-slate-700 to-orange-600',
];

export default function RestaurantCard({ restaurant, index = 0 }) {
  const { t } = useLanguage();
  const [imgError, setImgError] = useState(false);
  const palette = BANNER_PALETTES[index % BANNER_PALETTES.length];
  const deliveryMins = Number(restaurant.estimated_delivery_minutes || 30);
  const bannerSrc = getRestaurantBanner(restaurant);

  return (
    <Link
      to={`/restaurants/${restaurant.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
    >
      {/* Image Header */}
      <div className="relative h-44 w-full overflow-hidden">
        {bannerSrc && !imgError ? (
          <img
            src={bannerSrc}
            alt={restaurant.name}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${palette}`}>
            <Utensils className="h-12 w-12 text-white/75" />
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />

        {/* Top-left badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {restaurant.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-xs">
              <Star className="h-2.5 w-2.5 fill-white text-white" />
              {t('featured')}
            </span>
          )}
          {restaurant.is_zero_commission && (
            <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-xs">
              {t('zero_commission')}
            </span>
          )}
          {!restaurant.is_open && (
            <span className="rounded-full bg-slate-900/90 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
              {t('closed')}
            </span>
          )}
        </div>

        {/* Bottom-left time pill */}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
          <Clock className="h-3 w-3 text-amber-400" />
          {Math.max(15, deliveryMins - 5)}–{deliveryMins} min
        </span>

        {/* Bottom-right delivery fee pill */}
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-xs">
          <Bike className="h-3 w-3 text-orange-500" />
          Rs. {Number(restaurant.delivery_fee).toLocaleString()} {t('delivery_word')}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-extrabold leading-snug text-slate-900 transition group-hover:text-orange-600">
            {restaurant.name}
          </h3>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/70">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {Number(restaurant.rating).toFixed(1)}
            <span className="font-normal text-amber-600/80">({restaurant.total_reviews})</span>
          </span>
        </div>

        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="truncate">
            {restaurant.primary_branch?.area || restaurant.city?.name || 'Sukkur'} •{' '}
            {restaurant.cuisine_type}
          </span>
        </p>

        {/* Small bordered tag chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {restaurant.cuisine_type?.split('&').map((part) => (
            <span
              key={part.trim()}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
            >
              {part.trim()}
            </span>
          ))}
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            {t('zero_markup')}
          </span>
        </div>

        {/* Footer divider */}
        <div className="mt-auto mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
            {t('exact_menu_prices')}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white transition group-hover:bg-orange-500">
            {t('view_menu')}
            <ArrowRight className="h-3 w-3" />
          </span>
        </div>
      </div>
    </Link>
  );
}
