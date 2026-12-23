import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);

const STORAGE_KEY = 'bitebox_cart_v1';

const EMPTY_CART = {
  restaurant: null,
  items: [],
};

function buildCartItemKey(menuItemId, optionIds = [], instructions = '', unavailableAction = 'remove_item') {
  const sortedOpts = [...optionIds].sort((a, b) => a - b).join(',');
  return `${menuItemId}|${sortedOpts}|${instructions.trim()}|${unavailableAction}`;
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : EMPTY_CART;
    } catch {
      return EMPTY_CART;
    }
  });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [pendingReplace, setPendingReplace] = useState(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  const addItem = (restaurant, item, quantity = 1, specialInstructions = '', extras = {}) => {
    const selectedOptions = extras.selectedOptions || [];
    const selectedOptionIds = selectedOptions.map((o) => o.option_id);
    const unavailableAction = extras.unavailableAction || 'remove_item';
    const unitPrice = Number(
      extras.unitPrice ?? item.effective_price ?? item.discount_price ?? item.price
    );

    const newEntry = {
      menu_item_id: item.id,
      name: item.name,
      unit_price: unitPrice,
      quantity,
      special_instructions: specialInstructions.trim(),
      selected_options: selectedOptions,
      selected_option_ids: selectedOptionIds,
      unavailable_action: unavailableAction,
    };

    const restInfo = {
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      delivery_fee: Number(restaurant.delivery_fee || 80),
      min_order_amount: Number(restaurant.min_order_amount || 0),
      estimated_delivery_minutes: restaurant.estimated_delivery_minutes || 35,
    };

    // Single-restaurant cart validation using custom in-app modal (no browser confirm box)
    if (cart.restaurant && cart.restaurant.id !== restaurant.id && cart.items.length > 0) {
      setPendingReplace({
        currentRestaurantName: cart.restaurant.name,
        nextRestaurant: restInfo,
        newEntry,
      });
      return false;
    }

    const newKey = buildCartItemKey(
      item.id,
      selectedOptionIds,
      specialInstructions,
      unavailableAction
    );

    setCart((prev) => {
      const existingIndex = prev.items.findIndex(
        (entry) =>
          buildCartItemKey(
            entry.menu_item_id,
            entry.selected_option_ids || [],
            entry.special_instructions || '',
            entry.unavailable_action || 'remove_item'
          ) === newKey
      );
      let nextItems;
      if (existingIndex > -1) {
        nextItems = prev.items.map((entry, idx) =>
          idx === existingIndex
            ? { ...entry, quantity: entry.quantity + quantity }
            : entry
        );
      } else {
        nextItems = [...prev.items, newEntry];
      }
      return { restaurant: restInfo, items: nextItems };
    });

    setIsDrawerOpen(true);
    return true;
  };

  const confirmReplaceCart = () => {
    if (!pendingReplace) return;
    setCart({
      restaurant: pendingReplace.nextRestaurant,
      items: [pendingReplace.newEntry],
    });
    setPendingReplace(null);
    setIsDrawerOpen(true);
  };

  const cancelReplaceCart = () => {
    setPendingReplace(null);
  };

  const updateQuantity = (index, delta) => {
    setCart((prev) => {
      const nextItems = prev.items
        .map((item, idx) =>
          idx === index ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0);
      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems,
      };
    });
  };

  const removeItem = (index) => {
    setCart((prev) => {
      const nextItems = prev.items.filter((_, idx) => idx !== index);
      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems,
      };
    });
  };

  const clearCart = () => setCart(EMPTY_CART);

  const loadReorder = (order) => {
    if (!order?.restaurant || !Array.isArray(order.items) || order.items.length === 0) {
      return false;
    }
    setCart({
      restaurant: {
        id: order.restaurant.id,
        name: order.restaurant.name,
        slug: order.restaurant.slug,
        delivery_fee: Number(order.restaurant.delivery_fee ?? order.delivery_fee ?? 80),
        min_order_amount: Number(order.restaurant.min_order_amount ?? 0),
        estimated_delivery_minutes: order.restaurant.estimated_delivery_minutes ?? 35,
      },
      items: order.items
        .filter((i) => i.menu_item_id)
        .map((i) => ({
          menu_item_id: i.menu_item_id,
          name: i.item_name,
          unit_price: Number(i.unit_price),
          quantity: Number(i.quantity),
          special_instructions: i.special_instructions || '',
          selected_options: i.selected_options || [],
          selected_option_ids: (i.selected_options || []).map((o) => o.option_id).filter(Boolean),
          unavailable_action: i.unavailable_action || 'remove_item',
        })),
    });
    setIsDrawerOpen(true);
    return true;
  };

  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const deliveryFee = cart.items.length > 0 ? Number(cart.restaurant?.delivery_fee || 0) : 0;
  const total = subtotal + deliveryFee;

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        subtotal,
        deliveryFee,
        total,
        isDrawerOpen,
        setIsDrawerOpen,
        pendingReplace,
        confirmReplaceCart,
        cancelReplaceCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        loadReorder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
