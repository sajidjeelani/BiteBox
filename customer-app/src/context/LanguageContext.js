import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LANG_KEY = 'bitebox_lang';

const STRINGS = {
  ur: {
    app_name: 'BiteBox',
    home: 'Home',
    cart: 'Tokri',
    orders: 'Orders',
    profile: 'Account',
    search_placeholder: 'Sajji, Biryani, Zinger talash karein...',
    all_categories: 'Sab',
    open_now: 'Abhi Khula Hai',
    closed_now: 'Band Hai',
    report: 'Report',
    add_to_cart: 'Tokri Mein Dalein',
    empty_cart: 'Aapki tokri khali hai',
    place_order: 'Order Karein',
    active_orders: 'Faal Orders',
    order_history: 'Order History',
    expected_arrival: 'Expected Arrival',
    in_minutes: 'minutes mein',
    live_gps: 'Live GPS',
    rate_order: 'Order Rate Karein',
    reports_support: 'Reports & Madad',
    saved_addresses: 'Pate (Addresses)',
    sign_in: 'Login Karein',
    register: 'Account Banayein',
    sign_out: 'Logout',
    save: 'Save Karein',
    cancel: 'Mansookh',
    subtotal: 'Subtotal',
    delivery_fee: 'Delivery Fee',
    total: 'Kul Raqam',
  },
  en: {
    app_name: 'BiteBox',
    home: 'Home',
    cart: 'Cart',
    orders: 'Orders',
    profile: 'Account',
    search_placeholder: 'Search Sajji, Biryani, Zinger...',
    all_categories: 'All',
    open_now: 'Open Now',
    closed_now: 'Closed',
    report: 'Report',
    add_to_cart: 'Add to Cart',
    empty_cart: 'Your cart is empty',
    place_order: 'Place Order',
    active_orders: 'Active Orders',
    order_history: 'Order History',
    expected_arrival: 'Expected Arrival',
    in_minutes: 'minutes',
    live_gps: 'Live GPS',
    rate_order: 'Rate Order',
    reports_support: 'Reports & Support',
    saved_addresses: 'Saved Addresses',
    sign_in: 'Sign In',
    register: 'Create Account',
    sign_out: 'Sign Out',
    save: 'Save Changes',
    cancel: 'Cancel',
    subtotal: 'Subtotal',
    delivery_fee: 'Delivery Fee',
    total: 'Total',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState('ur');

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY)
      .then((saved) => {
        if (saved === 'en' || saved === 'ur') setLangState(saved);
      })
      .catch(() => {});
  }, []);

  const setLang = async (next) => {
    setLangState(next);
    try {
      await AsyncStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
  };

  const t = (key) => STRINGS[lang]?.[key] || STRINGS.en[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
