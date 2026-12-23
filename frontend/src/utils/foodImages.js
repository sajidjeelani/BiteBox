// Maps restaurants and menu items to API URLs first, then local /images/*.jpg assets.

const RESTAURANT_FALLBACKS = {
  'bunder-road-grill-bbq': '/images/bbq.jpg',
  'military-road-biryani-house': '/images/biryani.jpg',
  'barrage-view-cafe': '/images/burger.jpg',
  'clock-tower-pizza-fast-food': '/images/pizza.jpg',
  'city-karahi-shinwari': '/images/karahi.jpg',
};

export function getRestaurantBanner(restaurant) {
  if (restaurant?.banner_url) return restaurant.banner_url;
  if (restaurant?.slug && RESTAURANT_FALLBACKS[restaurant.slug]) {
    return RESTAURANT_FALLBACKS[restaurant.slug];
  }
  const cuisine = (restaurant?.cuisine_type || '').toLowerCase();
  if (cuisine.includes('biryani')) return '/images/biryani.jpg';
  if (cuisine.includes('pizza')) return '/images/pizza.jpg';
  if (cuisine.includes('burger') || cuisine.includes('cafe')) return '/images/burger.jpg';
  if (cuisine.includes('karahi') || cuisine.includes('shinwari')) return '/images/karahi.jpg';
  return '/images/bbq.jpg';
}

export function getDishImage(item, restaurant = null) {
  if (item?.image_url) return item.image_url;
  const name = (item?.name || '').toLowerCase();
  if (name.includes('biryani') || name.includes('pulao')) return '/images/biryani.jpg';
  if (name.includes('pizza')) return '/images/pizza.jpg';
  if (name.includes('burger') || name.includes('sandwich') || name.includes('fries') || name.includes('wing')) {
    return '/images/burger.jpg';
  }
  if (name.includes('karahi') || name.includes('handi') || name.includes('naan')) return '/images/karahi.jpg';
  if (
    name.includes('drink') ||
    name.includes('margarita') ||
    name.includes('water') ||
    name.includes('latte') ||
    name.includes('shake') ||
    name.includes('tea') ||
    name.includes('lassi') ||
    name.includes('soda') ||
    name.includes('raita')
  ) {
    return '/images/drink.jpg';
  }
  if (
    name.includes('kheer') ||
    name.includes('zarda') ||
    name.includes('cake') ||
    name.includes('brownie') ||
    name.includes('jamun')
  ) {
    return '/images/dessert.jpg';
  }
  return getRestaurantBanner(restaurant);
}

export const HERO_BANNER_IMAGE = '/images/hero-bbq.jpg';
