import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CreditCard, Upload, CheckCircle2, QrCode, Save } from 'lucide-react';
import api from '../../services/api';

const DEFAULT_PAYMENTS = {
  cod_enabled: true,
  easypaisa_enabled: false,
  easypaisa_account_title: '',
  easypaisa_number: '',
  easypaisa_qr_url: '',
  jazzcash_enabled: false,
  jazzcash_account_title: '',
  jazzcash_number: '',
  jazzcash_qr_url: '',
  bank_enabled: false,
  bank_name: '',
  bank_account_title: '',
  bank_iban: '',
  bank_qr_url: '',
  payment_instructions: '',
};

export default function VendorPaymentsPage() {
  const { restaurant, setRestaurant } = useOutletContext();
  const [form, setForm] = useState(DEFAULT_PAYMENTS);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (restaurant?.payment_settings) {
      setForm({ ...DEFAULT_PAYMENTS, ...restaurant.payment_settings });
    }
  }, [restaurant]);

  const handleUploadQr = async (key, file) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'qr');
      const res = await api.post('/vendor/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, [key]: res.data?.data?.url || '' }));
    } finally {
      setUploadingKey('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/vendor/restaurant/payments', { payment_settings: form });
      setRestaurant((prev) =>
        prev ? { ...prev, payment_settings: res.data?.data?.payment_settings } : prev
      );
      setNotice('Payment methods and QR codes saved.');
      setTimeout(() => setNotice(''), 3500);
    } finally {
      setSaving(false);
    }
  };

  const renderQrBlock = (label, enabledKey, titleKey, numberKey, qrKey) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <QrCode className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">{label}</h3>
            <p className="text-[11px] text-slate-500">Account details & scannable QR code</p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(form[enabledKey])}
            onChange={(e) => setForm({ ...form, [enabledKey]: e.target.checked })}
            className="h-4 w-4 accent-orange-500"
          />
          Enabled
        </label>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
        <div className="space-y-3">
          <div>
            <label className="mb-1 block font-bold text-slate-700">Account Title</label>
            <input
              value={form[titleKey] || ''}
              onChange={(e) => setForm({ ...form, [titleKey]: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {label === 'Bank Transfer' ? 'IBAN / Account Number' : 'Wallet Number'}
            </label>
            <input
              value={form[numberKey] || ''}
              onChange={(e) => setForm({ ...form, [numberKey]: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
            />
          </div>
          {label === 'Bank Transfer' && (
            <div>
              <label className="mb-1 block font-bold text-slate-700">Bank Name</label>
              <input
                value={form.bank_name || ''}
                onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                placeholder="e.g. Meezan Bank, HBL"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
              />
            </div>
          )}
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
          {form[qrKey] ? (
            <img src={form[qrKey]} alt={`${label} QR`} className="mb-2 h-28 w-28 rounded-lg object-contain bg-white p-1 border border-slate-200" />
          ) : (
            <QrCode className="mb-2 h-10 w-10 text-slate-300" />
          )}
          <label className="cursor-pointer rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploadingKey === qrKey ? 'Uploading...' : 'Upload QR Code'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleUploadQr(qrKey, e.target.files?.[0])}
            />
          </label>
        </div>
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Payment Methods & QR Codes</h1>
          <p className="text-xs text-slate-500">
            Configure COD, EasyPaisa, JazzCash, Bank Transfer, and upload scannable QR codes.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save Payment Settings'}</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Cash on Delivery */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CreditCard className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Cash on Delivery (COD)</h3>
            <p className="text-[11px] text-slate-500">Accept cash payments upon delivery</p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(form.cod_enabled)}
            onChange={(e) => setForm({ ...form, cod_enabled: e.target.checked })}
            className="h-4 w-4 accent-emerald-600"
          />
          Enabled
        </label>
      </div>

      {renderQrBlock('EasyPaisa', 'easypaisa_enabled', 'easypaisa_account_title', 'easypaisa_number', 'easypaisa_qr_url')}
      {renderQrBlock('JazzCash', 'jazzcash_enabled', 'jazzcash_account_title', 'jazzcash_number', 'jazzcash_qr_url')}
      {renderQrBlock('Bank Transfer', 'bank_enabled', 'bank_account_title', 'bank_iban', 'bank_qr_url')}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <label className="mb-1.5 block text-xs font-extrabold text-slate-900">
          Customer Payment Instructions
        </label>
        <textarea
          rows={3}
          value={form.payment_instructions || ''}
          onChange={(e) => setForm({ ...form, payment_instructions: e.target.value })}
          placeholder="Instructions shown to customers during payment..."
          className="w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-orange-400"
        />
      </div>
    </form>
  );
}
