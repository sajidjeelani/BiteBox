import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Flame,
  ArrowRight,
  Zap,
  CreditCard,
  Bike,
  Star,
  Clock,
  MapPin,
  Plus,
  History,
  RotateCcw,
  Trophy,
  Utensils,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import RestaurantCard from '../components/RestaurantCard';
import ItemCustomizationModal from '../components/ItemCustomizationModal';
import { getDishImage, HERO_BANNER_IMAGE } from '../utils/foodImages';

function DishCardImage({ item, restaurant, idx }) {
  const [imgError, setImgError] = useState(false);
  const src = getDishImage(item, restaurant);
  if (!src || imgError) {
    return (
      <div
        className={`flex h-full items-center justify-center ${
          idx % 2 === 0
            ? 'bg-gradient-to-br from-orange-500 to-amber-400'
            : 'bg-gradient-to-br from-rose-500 to-orange-400'
        }`}
      >
        <Utensils className="h-10 w-10 text-white/80" />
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

const HERO_SLIDES = (cityName, deliveryFee) => [
  {
    eyebrow: `${cityName.toUpperCase()}'S FAIR FOOD REVOLUTION`,
    titleStart: '0% Commission = ',
    titleHighlight: 'Real Restaurant',
    titleEnd: ' Menu Prices!',
    copy: `Other apps inflate dish prices by 30%. On BiteBox, restaurants keep 100% of their food earnings—so you pay exact dine-in prices with transparent Rs. ${deliveryFee}–150 delivery across ${cityName}.`,
    cta: `Explore ${cityName} Restaurants`,
    code: `${cityName.toUpperCase()}0`,
  },
  {
    eyebrow: 'FRESH & PIPING HOT',
    titleStart: 'Fast Delivery Across ',
    titleHighlight: cityName,
    titleEnd: ' in 25–35 Mins',
    copy: 'Insulated hot-box riders pick up straight from local kitchens on Military Road, Bunder Road, Barrage Road, and Station Road.',
    cta: 'Browse Open Kitchens',
    code: 'FREEDEL',
  },
  {
    eyebrow: 'TRUSTED & TRANSPARENT',
    titleStart: 'Support Local ',
    titleHighlight: 'City Kitchens',
    titleEnd: ' Directly',
    copy: 'Order biryani, BBQ platters, smash burgers, and karahi with zero hidden markup. Pay easily with Cash on Delivery today.',
    cta: 'Order Now',
    code: 'BITEBOX',
  },
];

export default function HomePage({ location, globalSearch = '', onGlobalSearchChange }) {
  const { user, isAuthenticated } = useAuth();
  const { addItem, loadReorder } = useCart();
  const navigate = useNavigate();

  const cityName = location.selectedCity?.name || 'Sukkur';
  const defaultFee = Number(location.selectedCity?.default_delivery_fee || 90);
  const slides = HERO_SLIDES(cityName, defaultFee);

  const [slideIndex, setSlideIndex] = useState(0);
  const [heroImgError, setHeroImgError] = useState(false);
  const [restaurants, setRestaurants] = useState([]);
  const [topDishes, setTopDishes] = useState([]);
  const [pastOrders, setPastOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('');
  const [lowDeliveryOnly, setLowDeliveryOnly] = useState(false);
  const [topRatedOnly, setTopRatedOnly] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedDish, setSelectedDish] = useState(null);

  const dishesScrollRef = useRef(null);

  useEffect(() => {
    const cityId = location.selectedCity?.id;
    api
      .get('/categories', { params: cityId ? { city_id: cityId } : {} })
      .then((res) => setCategories(res.data?.data || []))
      .catch(() => setCategories([]));
  }, [location.selectedCity?.id]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const params = {};
    if (location.selectedCity?.id) params.city_id = location.selectedCity.id;
    if (globalSearch.trim()) params.search = globalSearch.trim();
    if (activeCategory) params.category = activeCategory;
    if (featuredOnly) params.featured = true;

    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/restaurants', { params });
        if (active) setRestaurants(res.data?.data || []);
      } catch {
        if (active) setRestaurants([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [location.selectedCity?.id, globalSearch, activeCategory, featuredOnly]);

  useEffect(() => {
    let active = true;
    const cityId = location.selectedCity?.id;
    api
      .get('/restaurants', { params: cityId ? { city_id: cityId } : {} })
      .then(async (res) => {
        const list = (res.data?.data || []).slice(0, 5);
        const detailResponses = await Promise.all(
          list.map((r) => api.get(`/restaurants/${r.slug}`).catch(() => null))
        );
        const dishes = [];
        detailResponses.forEach((resp) => {
          const rest = resp?.data?.data;
          if (!rest) return;
          const allItems = (rest.menu_categories || []).flatMap((c) => c.items || []);
          const featuredItem = allItems.find((i) => i.is_featured) || allItems[0];
          if (featuredItem) {
            dishes.push({ restaurant: rest, item: featuredItem });
          }
        });
        if (active) setTopDishes(dishes);
      })
      .catch(() => {
        if (active) setTopDishes([]);
      });
    return () => {
      active = false;
    };
  }, [location.selectedCity?.id]);

  useEffect(() => {
    if (!isAuthenticated) {
      setPastOrders([]);
      return;
    }
    api
      .get('/orders', { params: { scope: 'history' } })
      .then((res) => setPastOrders((res.data?.data || []).slice(0, 3)))
      .catch(() => setPastOrders([]));
  }, [isAuthenticated]);

  const filteredRestaurants = restaurants.filter((r) => {
    if (lowDeliveryOnly && Number(r.delivery_fee) > 90) return false;
    if (topRatedOnly && Number(r.rating) < 4.5) return false;
    return true;
  });

  const resetFilters = () => {
    onGlobalSearchChange?.('');
    setActiveCategory('');
    setLowDeliveryOnly(false);
    setTopRatedOnly(false);
    setFeaturedOnly(false);
  };

  const scrollDishes = (dir) => {
    dishesScrollRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const scrollToRestaurants = () => {
    document.getElementById('restaurants-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleReorder = (order) => {
    if (loadReorder(order)) {
      navigate('/checkout');
    }
  };

  const slide = slides[slideIndex];

  return (
    <div className="bg-slate-50 pb-14">
      <div className="mx-auto max-w-7xl space-y-8 px-4 pt-5 sm:px-6">
        {/* 1. Dark Hero Carousel Banner with BBQ photography overlay */}
        <section className="relative overflow-hidden rounded-3xl bg-slate-950 px-6 py-12 text-white shadow-lg sm:px-12 sm:py-16">
          {!heroImgError && (
            <img
              src={HERO_BANNER_IMAGE}
              alt="BBQ Grill"
              onError={() => setHeroImgError(true)}
              className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover opacity-35 grayscale md:w-2/3"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/40" />

          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => setSlideIndex((i) => (i - 1 + slides.length) % slides.length)}
            className="absolute left-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-slate-800/80 text-white transition hover:bg-orange-500 sm:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => setSlideIndex((i) => (i + 1) % slides.length)}
            className="absolute right-3 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-slate-800/80 text-white transition hover:bg-orange-500 sm:flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-950/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              {slide.eyebrow}
            </span>

            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {slide.titleStart}
              <span className="text-orange-500">{slide.titleHighlight}</span>
              {slide.titleEnd}
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {slide.copy}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToRestaurants}
                className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
              >
                {slide.cta}
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/90 px-4 py-3 text-xs font-bold text-slate-200">
                Use Code: <span className="text-amber-400">{slide.code}</span>
              </span>
            </div>

            <div className="mt-7 flex items-center gap-2">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIndex ? 'w-7 bg-orange-500' : 'w-2 bg-slate-600 hover:bg-slate-500'
                  }`}
                />
              ))}
            </div>
          </div>
        </section>

        {location.locationNotice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800">
            {location.locationNotice}
          </div>
        )}

        {/* 2. 4-Column Value Proposition Strip */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-sm font-extrabold text-orange-600">
              0%
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">Zero Menu Markup</p>
              <p className="text-xs text-slate-500">Exact restaurant dine-in rates</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-xs font-extrabold text-emerald-700">
              Rs.{defaultFee}
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">Fair Delivery Fee</p>
              <p className="text-xs text-slate-500">Transparent rates in {cityName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
              <Zap className="h-5 w-5 fill-amber-400" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">25–35 Min Delivery</p>
              <p className="text-xs text-slate-500">Insulated hot-box riders</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <CreditCard className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">COD &amp; Digital Ready</p>
              <p className="text-xs text-slate-500">Safe Cash on Delivery today</p>
            </div>
          </div>
        </section>

        {/* 3. Most Ordered Food Carousel */}
        {topDishes.length > 0 && (
          <section>
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-orange-500">
                  {cityName}&apos;s Top Cravings
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  Most Ordered Food Across {cityName}
                </h2>
              </div>
              <div className="hidden items-center gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => scrollDishes(-1)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs hover:border-orange-300 hover:text-orange-600"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollDishes(1)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs hover:border-orange-300 hover:text-orange-600"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              ref={dishesScrollRef}
              className="no-scrollbar flex gap-4 overflow-x-auto pb-2"
            >
              {topDishes.map(({ restaurant, item }, idx) => (
                <div
                  key={`${restaurant.id}-${item.id}`}
                  className="flex w-72 shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-orange-300 hover:shadow-md"
                >
                  <div className="relative h-36 overflow-hidden">
                    <DishCardImage item={item} restaurant={restaurant} idx={idx} />
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      0% Markup
                    </span>
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                      <Clock className="h-2.5 w-2.5 text-amber-400" />
                      {restaurant.estimated_delivery_minutes} min
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-bold text-orange-600">{restaurant.name}</span>
                      <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-slate-700">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {Number(restaurant.rating).toFixed(1)}
                      </span>
                    </div>
                    <h3 className="mt-1 line-clamp-1 text-sm font-extrabold text-slate-900">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin className="h-3 w-3 text-slate-400" />
                      {restaurant.primary_branch?.area || cityName}
                    </p>

                    <div className="mt-auto mt-3 flex items-end justify-between border-t border-slate-100 pt-3">
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Menu Price
                        </p>
                        <p className="text-sm font-extrabold text-slate-900">
                          Rs. {Number(item.effective_price).toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if ((item.option_groups || []).length > 0) {
                            setSelectedDish({ restaurant, item });
                          } else {
                            addItem(restaurant, item, 1, '');
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-orange-600"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4. Order Again — Your Past Orders */}
        {isAuthenticated && pastOrders.length > 0 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
                  <History className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Order Again — Your Past Orders
                  </h2>
                  <p className="text-xs text-slate-500">
                    One-tap reorder with exact restaurant prices saved from your recent orders
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                Welcome back, {user?.name}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {pastOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{order.restaurant?.name}</p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        order.payment_method === 'cod'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {order.payment_method === 'cod' ? 'Cash on Delivery' : order.payment_method}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    #{order.order_number}
                    {order.placed_at
                      ? ` • ${new Date(order.placed_at).toLocaleDateString()}`
                      : ''}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                    {(order.items || []).map((i) => `${i.quantity}x ${i.item_name}`).join(', ')}
                  </p>
                  <div className="mt-auto mt-3 flex items-center justify-between border-t border-slate-200/80 pt-3">
                    <div>
                      <p className="text-[10px] text-slate-400">Total Paid</p>
                      <p className="text-sm font-extrabold text-slate-900">
                        Rs. {Number(order.total_amount).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleReorder(order)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-orange-400 bg-white px-3.5 py-1.5 text-xs font-bold text-orange-600 transition hover:bg-orange-500 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reorder
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 5. All Restaurants Filterable Grid */}
        <section id="restaurants-section" className="scroll-mt-24">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600">
                100% Direct Restaurant Menus
              </p>
              <h2 className="text-2xl font-extrabold text-slate-900">
                All Restaurants in {cityName}
              </h2>
            </div>

            <div className="flex w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 shadow-xs sm:w-80">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange?.(e.target.value)}
                placeholder={`Filter by name, dish, or ${cityName} area...`}
                className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 outline-none"
              />
            </div>
          </div>

          <div className="mb-3 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setActiveCategory('')}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  activeCategory === ''
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat === activeCategory ? '' : cat)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    activeCategory === cat
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setLowDeliveryOnly((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  lowDeliveryOnly
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <Bike className="h-3.5 w-3.5 text-orange-500" />
                Rs. 90 Delivery
              </button>
              <button
                type="button"
                onClick={() => setTopRatedOnly((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  topRatedOnly
                    ? 'border-amber-500 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                Top Rated 4.5+
              </button>
              <button
                type="button"
                onClick={() => setFeaturedOnly((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  featuredOnly
                    ? 'border-orange-500 bg-orange-50 text-orange-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <Trophy className="h-3.5 w-3.5 text-orange-500" />
                Featured Partners
              </button>
            </div>
          </div>

          <div className="mb-4 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Showing <strong className="text-slate-800">{filteredRestaurants.length}</strong>{' '}
              {filteredRestaurants.length === 1 ? 'restaurant' : 'restaurants'} in {cityName}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-bold text-orange-600 hover:underline"
            >
              Reset All Filters
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : filteredRestaurants.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-base font-semibold text-slate-800">No restaurants match these filters</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-full bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRestaurants.map((rest, idx) => (
                <RestaurantCard key={rest.id} restaurant={rest} index={idx} />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Food Customization Modal (for dishes with required/optional choices) */}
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
