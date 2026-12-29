import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LANG_KEY = 'bitebox_lang';

const TRANSLATIONS = {
  ur: {
    app_title: 'BiteBox Rider',
    login_title: 'Rider Portal Sign In',
    login_subtitle: 'Sirf registered delivery riders ke liye.',
    email: 'Email Address',
    password: 'Password',
    sign_in: 'Sign In Karein',
    signing_in: 'Sign in ho raha hai...',
    server_url: 'Server API URL',
    dashboard: 'Dashboard',
    active_deliveries: 'Faal Deliveries',
    order_history: 'Order History',
    payments_qr: 'Adayegi aur QR',
    profile: 'Profile',
    online: 'ONLINE',
    offline: 'OFFLINE',
    total_earning: 'Kul Kamai',
    cash_in_hand: 'Haath Mein Cash',
    delivered_today: 'Aaj Pohnche',
    active_orders: 'Faal Orders',
    my_rating: 'Meri Rating',
    daily: 'Rozana (14 din)',
    monthly: 'Mahana (6 mah)',
    earnings_overview: 'Kamai ka Jaiza',
    active: 'Faal',
    history: 'Tareekh',
    delivered: 'Pohnch Gaya',
    cancelled: 'Mansookh',
    pickup: 'PICKUP',
    dropoff: 'DROPOFF',
    call_customer: 'Gahak ko Call Karein',
    at_restaurant: 'At Restaurant',
    leaving_restaurant: 'Leaving Restaurant',
    mark_delivered: 'Delivered Karein',
    no_orders: 'Koi order mojood nahi hai.',
    loading: 'Load ho raha hai...',
    close: 'Band Karein',
    order_items: 'Order ki Cheezein',
    subtotal: 'Subtotal',
    delivery_fee: 'Delivery Fee',
    total: 'Kul Raqam',
    customer: 'Gahak (Customer)',
    sign_out: 'Sign Out',
    save: 'Save Karein',
    saving: 'Save ho raha hai...',
    upload_qr: 'QR Code Upload Karein',
    uploading: 'Upload ho raha hai...',
    enabled: 'Chalu',
    account_title: 'Account ka Naam (Title)',
    wallet_number: 'Wallet Number',
    bank_name: 'Bank ka Naam',
    iban_number: 'IBAN / Account Number',
    instructions: 'Gahak ke liye Payment Hidayat',
    profile_editable: 'Account Details (Sirf Naam aur Email)',
    request_edit: 'Super Admin ko Tabdeeli ki Darkhwast',
    send_request: 'Darkhwast Bhejein',
    reviews: 'Mere Reviews',
  },
  en: {
    app_title: 'BiteBox Rider',
    login_title: 'Rider Portal Sign In',
    login_subtitle: 'Strictly for registered delivery riders.',
    email: 'Email Address',
    password: 'Password',
    sign_in: 'Sign In',
    signing_in: 'Signing in...',
    server_url: 'Server API URL',
    dashboard: 'Dashboard',
    active_deliveries: 'Active Deliveries',
    order_history: 'Order History',
    payments_qr: 'Payments & QR',
    profile: 'Profile',
    online: 'ONLINE',
    offline: 'OFFLINE',
    total_earning: 'Total Earning',
    cash_in_hand: 'Cash in Hand',
    delivered_today: 'Delivered Today',
    active_orders: 'Active Orders',
    my_rating: 'My Rating',
    daily: 'Daily (14d)',
    monthly: 'Monthly (6m)',
    earnings_overview: 'Earnings Overview',
    active: 'Active',
    history: 'History',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    pickup: 'PICKUP',
    dropoff: 'DROPOFF',
    call_customer: 'Call Customer',
    at_restaurant: 'At Restaurant',
    leaving_restaurant: 'Leaving Restaurant',
    mark_delivered: 'Mark Delivered',
    no_orders: 'No orders found.',
    loading: 'Loading...',
    close: 'Close',
    order_items: 'Order Items',
    subtotal: 'Subtotal',
    delivery_fee: 'Delivery Fee',
    total: 'Total',
    customer: 'Customer',
    sign_out: 'Sign Out',
    save: 'Save Changes',
    saving: 'Saving...',
    upload_qr: 'Upload QR Code',
    uploading: 'Uploading...',
    enabled: 'Enabled',
    account_title: 'Account Title',
    wallet_number: 'Wallet Number',
    bank_name: 'Bank Name',
    iban_number: 'IBAN / Account Number',
    instructions: 'Customer Payment Instructions',
    profile_editable: 'Account Details (Name & Email Only)',
    request_edit: 'Request Admin to Edit Locked Details',
    send_request: 'Send Request',
    reviews: 'My Reviews',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState('ur');

  useEffect(() => {
    AsyncStorage.getItem(LANG_KEY)
      .then((saved) => {
        if (saved === 'ur' || saved === 'en') setLangState(saved);
      })
      .catch(() => {});
  }, []);

  const setLang = async (next) => {
    const val = next === 'en' ? 'en' : 'ur';
    setLangState(val);
    try {
      await AsyncStorage.setItem(LANG_KEY, val);
    } catch {
      // ignore
    }
  };

  const t = (key) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, isRomanUrdu: lang === 'ur', t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
