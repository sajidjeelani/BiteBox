import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CART_KEY = 'bitebox_customer_cart';
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [restaurant, setRestaurant] = useState(null);
  const [items, setItems] = useState([]);

  useEffect(() => {
    AsyncStorage.getItem(CART_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        setRestaurant(parsed.restaurant || null);
        setItems(Array.isArray(parsed.items) ? parsed.items : []);
      })
      .catch(() => {});
  }, []);

  const persist = async (nextRest, nextItems) => {
    setRestaurant(nextRest);
    setItems(nextItems);
    try {
      await AsyncStorage.setItem(
        CART_KEY,
        JSON.stringify({ restaurant: nextRest, items: nextItems })
      );
    } catch {
      // ignore
    }
  };

  const addItem = (targetRestaurant, menuItem, selectedOptions = [], specialInstructions = '') => {
    const isDifferentRest = restaurant && restaurant.id !== targetRestaurant.id;
    const baseItems = isDifferentRest ? [] : items;
    const optIds = selectedOptions.map((o) => o.id).sort((a, b) => a - b);
    const key = `${menuItem.id}:${optIds.join(',')}`;
    const optExtra = selectedOptions.reduce((s, o) => s + Number(o.price_delta || 0), 0);
    const unitPrice = Number(menuItem.discount_price || menuItem.price || 0) + optExtra;

    const existing = baseItems.find((x) => x.key === key);
    let nextItems;
    if (existing) {
      nextItems = baseItems.map((x) =>
        x.key === key ? { ...x, quantity: x.quantity + 1 } : x
      );
    } else {
      nextItems = [
        ...baseItems,
        {
          key,
          menu_item_id: menuItem.id,
          name: menuItem.name,
          unit_price: unitPrice,
          quantity: 1,
          selected_options: selectedOptions,
          selected_option_ids: optIds,
          special_instructions: specialInstructions,
        },
      ];
    }
    persist(
      {
        id: targetRestaurant.id,
        name: targetRestaurant.name,
        slug: targetRestaurant.slug,
        delivery_fee: Number(targetRestaurant.delivery_fee ?? 80),
        own_delivery_fee: targetRestaurant.own_delivery_fee,
        min_order_amount: Number(targetRestaurant.min_order_amount ?? 0),
      },
      nextItems
    );
  };

  const updateQty = (key, delta) => {
    const nextItems = items
      .map((x) => (x.key === key ? { ...x, quantity: x.quantity + delta } : x))
      .filter((x) => x.quantity > 0);
    persist(nextItems.length ? restaurant : null, nextItems);
  };

  const clearCart = () => persist(null, []);

  const itemCount = items.reduce((s, x) => s + x.quantity, 0);
  const subtotal = items.reduce((s, x) => s + x.unit_price * x.quantity, 0);
  const deliveryFee = items.length ? Number(restaurant?.delivery_fee ?? 80) : 0;
  const total = subtotal + deliveryFee;

  return (
    <CartContext.Provider
      value={{
        restaurant,
        items,
        itemCount,
        subtotal,
        deliveryFee,
        total,
        addItem,
        updateQty,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
