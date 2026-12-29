import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LANG_KEY = 'bitebox_lang';

const STRINGS = {
  ur: {
    app_title: 'BiteBox Restaurant',
    login_title: 'Restaurant Portal Login',
    login_subtitle: 'Orders, menu aur earnings mobile se manage karein',
    email: 'Email Pata',
    password: 'Password',
    server_url: 'Server API URL',
    sign_in: 'Login Karein',
    signing_in: 'Login ho raha hai...',
    dashboard: 'Dashboard',
    orders: 'Orders',
    menu: 'Menu',
    ads: 'Ads',
    create_ad: 'Naya Ad',
    add_item: 'Naya Item',
    payments_qr: 'Adayegi',
    settings: 'Settings',
    open: 'KHULA',
    closed: 'BAND',
    today_earnings: 'Aaj ki Kamai',
    total_earnings: 'Kul Kamai',
    active_orders: 'Faal Orders',
    delivered: 'Pohnch Gaya',
    earnings_overview: 'Kamai ka Jaiza',
    daily: 'Rozana',
    weekly: 'Haftawar',
    monthly: 'Mahana',
    confirm_order: 'Tasdeeq',
    mark_preparing: 'Tayyar Karna',
    mark_ready: 'Tayyar Hai',
    cancel: 'Mansookh',
    reports: 'Reports & Madad',
    sign_out: 'Logout',
    save: 'Save Karein',
    saving: 'Save ho raha hai...',
  },
  en: {
    app_title: 'BiteBox Restaurant',
    login_title: 'Restaurant Portal Login',
    login_subtitle: 'Manage orders, menu, and earnings from mobile',
    email: 'Email Address',
    password: 'Password',
    server_url: 'Server API URL',
    sign_in: 'Sign In',
    signing_in: 'Signing in...',
    dashboard: 'Dashboard',
    orders: 'Orders',
    menu: 'Menu',
    ads: 'Ads',
    create_ad: 'New Ad',
    add_item: 'Add Item',
    payments_qr: 'Payments',
    settings: 'Settings',
    open: 'OPEN',
    closed: 'CLOSED',
    today_earnings: "Today's Earnings",
    total_earnings: 'Total Earnings',
    active_orders: 'Active Orders',
    delivered: 'Delivered',
    earnings_overview: 'Earnings Overview',
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
    confirm_order: 'Confirm',
    mark_preparing: 'Preparing',
    mark_ready: 'Ready',
    cancel: 'Cancel',
    reports: 'Reports & Support',
    sign_out: 'Sign Out',
    save: 'Save Changes',
    saving: 'Saving...',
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
