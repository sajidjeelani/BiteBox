import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const DEFAULT_SETTINGS = {
  company_name: 'BiteBox',
  company_tagline: '0% Commission Food Delivery',
  company_email: 'support@bitebox.pk',
  company_phone: '+92 71 5620000',
  company_whatsapp: '+92 300 0000000',
  company_country: 'Pakistan',
  company_address: 'Main Military Road, Sukkur',
  company_website: '',
  company_latitude: '27.7052',
  company_longitude: '68.8574',
  company_logo_url: '',
  company_favicon_url: '',
  receipt_footer: 'Thank you for ordering with BiteBox!',

  timezone: 'Asia/Karachi',
  time_format: '12h',
  currency_code: 'PKR',
  currency_symbol: 'Rs.',
  currency_position: 'left',
  decimal_digits: 0,
  copyright_text: '© 2026 BiteBox Technologies. All rights reserved.',
  cookies_text: 'We use necessary cookies to enhance your browsing experience and remember your preferences.',
  cookies_enabled: false,

  default_commission_pct: 0,
  delivery_commission_pct: 0,
  free_delivery_over_enabled: false,
  free_delivery_over_amount: 2500,
  free_delivery_distance_enabled: false,
  free_delivery_distance_km: 0,
  veg_nonveg_enabled: true,
  commission_model_enabled: false,
  subscription_model_enabled: true,
  include_tax_enabled: false,
  admin_order_notification_enabled: true,
  order_notification_type: 'manual',
  additional_charge_enabled: false,
  additional_charge_name: 'Service Fee',
  additional_charge_amount: 0,
  partial_payment_enabled: false,
  partial_payment_method: 'both',
  guest_checkout_enabled: false,
  country_picker_enabled: false,
};

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  setSettings: () => {},
  refreshSettings: async () => {},
  formatPrice: (amount) => `Rs. ${Number(amount || 0).toLocaleString()}`,
});

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const applyDocumentBranding = useCallback((s) => {
    if (!s) return;
    if (s.company_name) {
      document.title = s.company_tagline
        ? `${s.company_name} — ${s.company_tagline}`
        : s.company_name;
    }
    if (s.company_favicon_url) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = s.company_favicon_url;
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await api.get('/business-settings');
      if (res.data?.data) {
        const merged = { ...DEFAULT_SETTINGS, ...res.data.data };
        setSettings(merged);
        applyDocumentBranding(merged);
      }
    } catch {
      // keep defaults if offline
    }
  }, [applyDocumentBranding]);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const updateSettingsLocally = useCallback(
    (next) => {
      const merged = { ...DEFAULT_SETTINGS, ...next };
      setSettings(merged);
      applyDocumentBranding(merged);
    },
    [applyDocumentBranding]
  );

  const formatPrice = useCallback(
    (amount) => {
      const num = Number(amount || 0);
      const digits = Number.isInteger(settings.decimal_digits) ? settings.decimal_digits : 0;
      const formatted = num.toLocaleString(undefined, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });
      const sym = settings.currency_symbol || 'Rs.';
      return settings.currency_position === 'right'
        ? `${formatted} ${sym}`
        : `${sym} ${formatted}`;
    },
    [settings.currency_symbol, settings.currency_position, settings.decimal_digits]
  );

  return (
    <SettingsContext.Provider
      value={{
        settings,
        setSettings: updateSettingsLocally,
        refreshSettings,
        formatPrice,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
