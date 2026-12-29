import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Building2,
  Sliders,
  ShieldAlert,
  Power,
  CheckCircle2,
  AlertTriangle,
  Upload,
  RotateCcw,
  Save,
} from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import EmailPreferencesCard from '../../components/EmailPreferencesCard';

const TIMEZONES = [
  { value: 'Asia/Karachi', label: '(GMT+05:00) Karachi, Islamabad, Lahore' },
  { value: 'Asia/Dubai', label: '(GMT+04:00) Dubai, Abu Dhabi' },
  { value: 'Asia/Riyadh', label: '(GMT+03:00) Riyadh, Jeddah' },
  { value: 'Europe/London', label: '(GMT+00:00) London' },
  { value: 'UTC', label: '(GMT+00:00) UTC' },
];

const CURRENCIES = [
  { code: 'PKR', symbol: 'Rs.', label: 'PKR ( Rs. )' },
  { code: 'USD', symbol: '$', label: 'USD ( $ )' },
  { code: 'AED', symbol: 'AED', label: 'AED ( د.إ )' },
  { code: 'GBP', symbol: '£', label: 'GBP ( £ )' },
];

function Toggle({ checked, onChange, label, hint }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate-800">{label}</p>
        {hint && <p className="text-[10px] text-slate-500">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center rounded-full transition ${
          checked ? 'bg-emerald-500' : 'bg-slate-300'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export default function AdminSettingsPage() {
  const { setStoreStatus } = useOutletContext();
  const { setSettings: setGlobalSettings } = useSettings();

  const [accepting, setAccepting] = useState(true);
  const [closeReason, setCloseReason] = useState('');
  const [form, setForm] = useState(null);
  const [initialForm, setInitialForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/settings')
      .then((res) => {
        const s = res.data?.data?.store_status;
        if (s) {
          setAccepting(Boolean(s.accepting_orders));
          setCloseReason(s.close_reason || '');
        }
        const b = res.data?.data?.business;
        if (b) {
          setForm(b);
          setInitialForm(b);
        }
      })
      .catch(() => setError('Failed to load business settings.'));
  }, []);

  const flash = (msg) => {
    setError('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const saveOrderStatus = async (nextAccepting) => {
    try {
      const res = await api.put('/admin/settings/orders-status', {
        accepting_orders: nextAccepting,
        close_reason: closeReason,
      });
      const updated = res.data?.data;
      setAccepting(Boolean(updated.accepting_orders));
      setStoreStatus(updated);
      flash(res.data?.message || 'Order status updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update order status.');
    }
  };

  const handleUpload = async (e, type, fieldKey) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(type);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', type);
      const res = await api.post('/admin/settings/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.data?.url;
      if (url) {
        setField(fieldKey, url);
        flash(`${type === 'logo' ? 'Logo' : 'Favicon'} uploaded. Click "Save Info" to apply everywhere.`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Image upload failed (PNG/JPG/WebP/ICO/SVG max 2MB).');
    } finally {
      setUploading('');
    }
  };

  const handleSaveBusiness = async (e) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.put('/admin/settings/business', form);
      const saved = res.data?.data;
      setForm(saved);
      setInitialForm(saved);
      setGlobalSettings(saved);
      flash('Business settings saved and applied to Website, Admin, and Vendor portals.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save business settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return (
      <div className="p-6 text-xs font-semibold text-slate-500">Loading business settings...</div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Business Setup</h1>
          <p className="text-xs text-slate-500">
            Update company details, branding, currency, and business rules — changes apply immediately across the Website, Admin, and Vendor portals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => initialForm && setForm(initialForm)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveBusiness}
            className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-orange-600 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Info'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {/* 1. Platform Order Acceptance Toggle */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-orange-500" />
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Platform Order Acceptance</h2>
              <p className="text-[11px] text-slate-500">
                {accepting
                  ? 'Customers can browse and place orders normally.'
                  : 'New orders are currently BLOCKED with an inline alert banner on the storefront.'}
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              accepting ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}
          >
            {accepting ? 'OPEN' : 'CLOSED'}
          </span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Close Reason Message (shown inline at top of website)
            </label>
            <input
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
              placeholder="e.g. Heavy rain in Sukkur — deliveries temporarily paused for 30 minutes."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => saveOrderStatus(true)}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Power className="h-3.5 w-3.5" /> Open Orders
            </button>
            <button
              type="button"
              onClick={() => saveOrderStatus(false)}
              className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              <Power className="h-3.5 w-3.5" /> Close All
            </button>
          </div>
        </div>
      </div>

      <EmailPreferencesCard />

      <form onSubmit={handleSaveBusiness} className="space-y-6">
        {/* 2. Company Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="h-4 w-4 text-orange-500" />
            <h2 className="text-sm font-extrabold text-slate-900">Company Information</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Company Name *</label>
              <input
                required
                value={form.company_name}
                onChange={(e) => setField('company_name', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Email</label>
              <input
                type="email"
                value={form.company_email}
                onChange={(e) => setField('company_email', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Phone</label>
              <input
                value={form.company_phone}
                onChange={(e) => setField('company_phone', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Country</label>
              <input
                value={form.company_country}
                onChange={(e) => setField('company_country', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Tagline / Subtitle</label>
              <input
                value={form.company_tagline}
                onChange={(e) => setField('company_tagline', e.target.value)}
                placeholder="0% Commission Food Delivery"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">WhatsApp Number</label>
              <input
                value={form.company_whatsapp}
                onChange={(e) => setField('company_whatsapp', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Website URL</label>
              <input
                value={form.company_website}
                onChange={(e) => setField('company_website', e.target.value)}
                placeholder="Enter your website address"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">Address</label>
              <textarea
                rows={2}
                value={form.company_address}
                onChange={(e) => setField('company_address', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Receipt Footer Text</label>
              <textarea
                rows={2}
                value={form.receipt_footer}
                onChange={(e) => setField('receipt_footer', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Latitude (Internal)</label>
              <input
                value={form.company_latitude}
                onChange={(e) => setField('company_latitude', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Longitude (Internal)</label>
              <input
                value={form.company_longitude}
                onChange={(e) => setField('company_longitude', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>

            {/* Logo Upload & Preview */}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Logo (3:1)</label>
              <div className="flex items-center gap-2">
                {form.company_logo_url ? (
                  <img
                    src={form.company_logo_url}
                    alt="Logo"
                    className="h-9 w-20 rounded-lg border border-slate-200 bg-white object-contain p-1"
                  />
                ) : (
                  <div className="flex h-9 w-20 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-[10px] font-bold text-slate-400">
                    No Logo
                  </div>
                )}
                <label className="flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading === 'logo' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUpload(e, 'logo', 'company_logo_url')}
                  />
                </label>
              </div>
            </div>

            {/* Favicon Upload & Preview */}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Favicon (1:1)</label>
              <div className="flex items-center gap-2">
                {form.company_favicon_url ? (
                  <img
                    src={form.company_favicon_url}
                    alt="Favicon"
                    className="h-9 w-9 rounded-lg border border-slate-200 bg-white object-contain p-1"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-[10px] font-bold text-slate-400">
                    1:1
                  </div>
                )}
                <label className="flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading === 'favicon' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUpload(e, 'favicon', 'company_favicon_url')}
                  />
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* 3. General Settings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Sliders className="h-4 w-4 text-orange-500" />
            <h2 className="text-sm font-extrabold text-slate-900">General Settings</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Time Zone</label>
              <select
                value={form.timezone}
                onChange={(e) => setField('timezone', e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-400"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Time Format</label>
              <select
                value={form.time_format}
                onChange={(e) => setField('time_format', e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-400"
              >
                <option value="12h">12 hour (01:30 PM)</option>
                <option value="24h">24 hour (13:30)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Currency</label>
              <select
                value={form.currency_code}
                onChange={(e) => {
                  const found = CURRENCIES.find((c) => c.code === e.target.value);
                  setField('currency_code', e.target.value);
                  if (found) setField('currency_symbol', found.symbol);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-400"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Currency Symbol Position</label>
              <select
                value={form.currency_position}
                onChange={(e) => setField('currency_position', e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-400"
              >
                <option value="left">Left ({form.currency_symbol} 123)</option>
                <option value="right">Right (123 {form.currency_symbol})</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Digits After Decimal Point</label>
              <input
                type="number"
                min={0}
                max={4}
                value={form.decimal_digits}
                onChange={(e) => setField('decimal_digits', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Copyright Text</label>
              <input
                value={form.copyright_text}
                onChange={(e) => setField('copyright_text', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Currency Symbol (Custom)</label>
              <input
                value={form.currency_symbol}
                onChange={(e) => setField('currency_symbol', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Toggle
              checked={form.cookies_enabled}
              onChange={(v) => setField('cookies_enabled', v)}
              label="Show Cookies Banner"
              hint="Displays consent bar on storefront"
            />
            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">Cookies Text</label>
              <textarea
                rows={2}
                value={form.cookies_text}
                onChange={(e) => setField('cookies_text', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
          </div>
        </section>

        {/* 4. Business Rule Settings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Sliders className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-extrabold text-slate-900">Business Rule Settings</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Default Commission (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={form.default_commission_pct}
                onChange={(e) => setField('default_commission_pct', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Commission on Delivery Charge (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={form.delivery_commission_pct}
                onChange={(e) => setField('delivery_commission_pct', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Free Delivery Over ({form.currency_symbol})
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={form.free_delivery_over_amount}
                  onChange={(e) => setField('free_delivery_over_amount', Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
                />
                <input
                  type="checkbox"
                  checked={form.free_delivery_over_enabled}
                  onChange={(e) => setField('free_delivery_over_enabled', e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Toggle
              checked={form.veg_nonveg_enabled}
              onChange={(v) => setField('veg_nonveg_enabled', v)}
              label="Veg / Non-Veg Option"
            />
            <Toggle
              checked={form.commission_model_enabled}
              onChange={(v) => setField('commission_model_enabled', v)}
              label="Commission Base Business Model"
            />
            <Toggle
              checked={form.subscription_model_enabled}
              onChange={(v) => setField('subscription_model_enabled', v)}
              label="Subscription Base Business Model"
            />
            <Toggle
              checked={form.include_tax_enabled}
              onChange={(v) => setField('include_tax_enabled', v)}
              label="Include TAX Amount"
            />
            <Toggle
              checked={form.admin_order_notification_enabled}
              onChange={(v) => setField('admin_order_notification_enabled', v)}
              label="Order Notification For Admin"
            />
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <span className="text-xs font-bold text-slate-800">Notification Type</span>
              <div className="flex items-center gap-3 text-xs">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="order_notification_type"
                    checked={form.order_notification_type === 'firebase'}
                    onChange={() => setField('order_notification_type', 'firebase')}
                    className="accent-orange-500"
                  />
                  Firebase
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="order_notification_type"
                    checked={form.order_notification_type === 'manual'}
                    onChange={() => setField('order_notification_type', 'manual')}
                    className="accent-orange-500"
                  />
                  Manual
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Toggle
              checked={form.additional_charge_enabled}
              onChange={(v) => setField('additional_charge_enabled', v)}
              label="Additional Charge"
            />
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Additional Charge Name</label>
              <input
                value={form.additional_charge_name}
                onChange={(e) => setField('additional_charge_name', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Charge Amount ({form.currency_symbol})
              </label>
              <input
                type="number"
                min={0}
                value={form.additional_charge_amount}
                onChange={(e) => setField('additional_charge_amount', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Toggle
              checked={form.partial_payment_enabled}
              onChange={(v) => setField('partial_payment_enabled', v)}
              label="Partial Payment"
            />
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <span className="text-xs font-bold text-slate-800">Pay Rest Using</span>
              <div className="flex items-center gap-2 text-[11px]">
                {['cod', 'digital', 'both'].map((m) => (
                  <label key={m} className="flex items-center gap-1 capitalize cursor-pointer">
                    <input
                      type="radio"
                      name="partial_payment_method"
                      checked={form.partial_payment_method === m}
                      onChange={() => setField('partial_payment_method', m)}
                      className="accent-orange-500"
                    />
                    {m}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Free Delivery Distance (Km)</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={form.free_delivery_distance_km}
                  onChange={(e) => setField('free_delivery_distance_km', Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
                />
                <input
                  type="checkbox"
                  checked={form.free_delivery_distance_enabled}
                  onChange={(e) => setField('free_delivery_distance_enabled', e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Toggle
              checked={form.guest_checkout_enabled}
              onChange={(v) => setField('guest_checkout_enabled', v)}
              label="Guest Checkout"
            />
            <Toggle
              checked={form.country_picker_enabled}
              onChange={(v) => setField('country_picker_enabled', v)}
              label="Country Picker"
            />
          </div>
        </section>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => initialForm && setForm(initialForm)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-orange-600 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Info'}
          </button>
        </div>
      </form>
    </div>
  );
}
