import { useEffect, useState } from 'react';
import { CreditCard, Upload, CheckCircle2, QrCode, Save, ShieldCheck, ShieldOff } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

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

export default function DriverPaymentsPage() {
  const { isRomanUrdu } = useLanguage();
  const [form, setForm] = useState(DEFAULT_PAYMENTS);
  const [allowDirectPayment, setAllowDirectPayment] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/driver/payments')
      .then((res) => {
        const d = res.data?.data;
        if (d) {
          setAllowDirectPayment(Boolean(d.allow_direct_payment));
          setForm({ ...DEFAULT_PAYMENTS, ...(d.payment_settings || {}) });
        }
      })
      .catch(() => setError(isRomanUrdu ? 'Payment settings load nahi ho sakein.' : 'Could not load payment settings.'))
      .finally(() => setLoading(false));
  }, []);

  const handleUploadQr = async (key, file) => {
    if (!file) return;
    setUploadingKey(key);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/driver/payments/qr', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, [key]: res.data?.data?.url || '' }));
    } catch (err) {
      setError(err.response?.data?.message || (isRomanUrdu ? 'QR upload nahi ho saka.' : 'Could not upload QR code.'));
    } finally {
      setUploadingKey('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await api.put('/driver/payments', { payment_settings: form });
      const d = res.data?.data;
      if (d?.payment_settings) {
        setForm({ ...DEFAULT_PAYMENTS, ...d.payment_settings });
      }
      setNotice(
        isRomanUrdu
          ? 'Payment methods aur QR codes kamyabi se save ho gaye.'
          : 'Payment methods and QR codes saved.'
      );
      setTimeout(() => setNotice(''), 3500);
    } catch (err) {
      setError(err.response?.data?.message || (isRomanUrdu ? 'Settings save nahi ho sakein.' : 'Could not save payment settings.'));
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
            <p className="text-[11px] text-slate-500">
              {isRomanUrdu ? 'Account tafseel aur scannable QR code' : 'Account details & scannable QR code'}
            </p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(form[enabledKey])}
            onChange={(e) => setForm({ ...form, [enabledKey]: e.target.checked })}
            className="h-4 w-4 accent-orange-500"
          />
          {isRomanUrdu ? 'Chalu (Enabled)' : 'Enabled'}
        </label>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
        <div className="space-y-3">
          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {isRomanUrdu ? 'Account ka Naam (Title)' : 'Account Title'}
            </label>
            <input
              value={form[titleKey] || ''}
              onChange={(e) => setForm({ ...form, [titleKey]: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">
              {label === 'Bank Transfer'
                ? isRomanUrdu ? 'IBAN / Account Number' : 'IBAN / Account Number'
                : isRomanUrdu ? 'Wallet Number' : 'Wallet Number'}
            </label>
            <input
              value={form[numberKey] || ''}
              onChange={(e) => setForm({ ...form, [numberKey]: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
            />
          </div>
          {label === 'Bank Transfer' && (
            <div>
              <label className="mb-1 block font-bold text-slate-700">
                {isRomanUrdu ? 'Bank ka Naam' : 'Bank Name'}
              </label>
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
            <img
              src={form[qrKey]}
              alt={`${label} QR`}
              className="mb-2 h-28 w-28 rounded-lg object-contain bg-white p-1 border border-slate-200"
            />
          ) : (
            <QrCode className="mb-2 h-10 w-10 text-slate-300" />
          )}
          <label className="cursor-pointer rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5">
            <Upload className="h-3.5 w-3.5" />
            <span>
              {uploadingKey === qrKey
                ? isRomanUrdu ? 'Upload ho raha hai...' : 'Uploading...'
                : isRomanUrdu ? 'QR Code Upload Karein' : 'Upload QR Code'}
            </span>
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

  if (loading) {
    return (
      <div className="p-8 text-center text-xs font-semibold text-slate-500">
        {isRomanUrdu ? 'Payment settings load ho rahi hain...' : 'Loading payment settings...'}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            {isRomanUrdu ? 'Payment Methods aur QR Codes' : 'Payment Methods & QR Codes'}
          </h1>
          <p className="text-xs text-slate-500">
            {isRomanUrdu
              ? 'EasyPaisa, JazzCash, Bank Transfer aur scannable QR codes save karein.'
              : 'Configure COD, EasyPaisa, JazzCash, Bank Transfer, and upload scannable QR codes.'}
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>
            {saving
              ? isRomanUrdu ? 'Save ho raha hai...' : 'Saving...'
              : isRomanUrdu ? 'Payment Settings Save Karein' : 'Save Payment Settings'}
          </span>
        </button>
      </div>

      {/* Admin Direct Payment Status Banner */}
      <div
        className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold ${
          allowDirectPayment
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-amber-200 bg-amber-50 text-amber-800'
        }`}
      >
        {allowDirectPayment ? (
          <>
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              {isRomanUrdu
                ? 'Super Admin ne aap ke liye Direct Payment chalu kar di hai. Jab aap Online honge to gahak order karte waqt aap ki bank/wallet tafseel dekh sakenge.'
                : 'Direct Payment is enabled by Super Admin. While you are Online, customers can see your account details & QR codes when placing an order.'}
            </span>
          </>
        ) : (
          <>
            <ShieldOff className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              {isRomanUrdu
                ? 'Direct Payment abhi Admin ki taraf se band hai. Aap apni details aur QR codes save rakh sakte hain — Admin ke ijazat dene par yeh checkout par dikhayi dein gi.'
                : 'Direct Payment is currently disabled by Admin. You can save your account details and QR codes now — they will appear at checkout once Admin enables it.'}
            </span>
          </>
        )}
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
          {error}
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
            <p className="text-[11px] text-slate-500">
              {isRomanUrdu ? 'Delivery ke waqt cash wasool karein' : 'Accept cash payments upon delivery'}
            </p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <input
            type="checkbox"
            checked={Boolean(form.cod_enabled)}
            onChange={(e) => setForm({ ...form, cod_enabled: e.target.checked })}
            className="h-4 w-4 accent-emerald-600"
          />
          {isRomanUrdu ? 'Chalu (Enabled)' : 'Enabled'}
        </label>
      </div>

      {renderQrBlock('EasyPaisa', 'easypaisa_enabled', 'easypaisa_account_title', 'easypaisa_number', 'easypaisa_qr_url')}
      {renderQrBlock('JazzCash', 'jazzcash_enabled', 'jazzcash_account_title', 'jazzcash_number', 'jazzcash_qr_url')}
      {renderQrBlock('Bank Transfer', 'bank_enabled', 'bank_account_title', 'bank_iban', 'bank_qr_url')}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <label className="mb-1.5 block text-xs font-extrabold text-slate-900">
          {isRomanUrdu ? 'Gahak ke liye Payment Hidayat' : 'Customer Payment Instructions'}
        </label>
        <textarea
          rows={3}
          value={form.payment_instructions || ''}
          onChange={(e) => setForm({ ...form, payment_instructions: e.target.value })}
          placeholder={
            isRomanUrdu
              ? 'Maslan: Payment bhejne ke baad screenshot ya TID dikhayein.'
              : 'Instructions shown to customers during payment...'
          }
          className="w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-orange-400"
        />
      </div>
    </form>
  );
}
