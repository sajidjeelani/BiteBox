import { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Download,
  Eye,
  Search,
  AlertCircle,
  X,
  Wallet,
  CalendarDays,
  ReceiptText,
} from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useLanguage } from '../../context/LanguageContext';

const METHODS = ['Cash', 'JazzCash', 'EasyPaisa', 'Bank Transfer'];

export default function AdminCashCollectionPage() {
  const { formatPrice } = useSettings();
  const { t } = useLanguage();

  const [drivers, setDrivers] = useState([]);
  const [collections, setCollections] = useState([]);
  const [summary, setSummary] = useState({
    total_outstanding_cash: 0,
    total_collected_all_time: 0,
    total_collected_today: 0,
    transactions_count: 0,
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error', text: string }
  const [selectedTx, setSelectedTx] = useState(null);

  const [form, setForm] = useState({
    driver_id: '',
    payment_method: 'Cash',
    reference: '',
    amount: '',
    note: '',
  });

  const load = async (searchQuery = '') => {
    try {
      const res = await api.get('/admin/cash-collections', {
        params: searchQuery ? { search: searchQuery } : {},
      });
      const payload = res.data?.data || {};
      setDrivers(payload.drivers || []);
      setCollections(payload.collections || []);
      if (payload.summary) setSummary(payload.summary);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.response?.data?.message || 'Could not load cash collection data.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectedDriver = useMemo(
    () => drivers.find((d) => String(d.id) === String(form.driver_id)) || null,
    [drivers, form.driver_id]
  );

  const handleReset = () => {
    setForm({
      driver_id: '',
      payment_method: 'Cash',
      reference: '',
      amount: '',
      note: '',
    });
    setNotice(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice(null);

    if (!form.driver_id) {
      setNotice({ type: 'error', text: 'Please select a deliveryman.' });
      return;
    }
    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      setNotice({ type: 'error', text: 'Please enter a valid amount greater than 0.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/admin/cash-collections', {
        driver_id: Number(form.driver_id),
        amount: amt,
        payment_method: form.payment_method.trim() || 'Cash',
        reference: form.reference.trim() || null,
        note: form.note.trim() || null,
      });

      setNotice({
        type: 'success',
        text: res.data?.message || 'Cash collected successfully.',
      });

      setForm({
        driver_id: '',
        payment_method: 'Cash',
        reference: '',
        amount: '',
        note: '',
      });
      load(search);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.response?.data?.message || 'Failed to collect cash.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    load(search);
  };

  const handleExportCsv = () => {
    if (collections.length === 0) return;
    const headers = [
      'SL',
      'Collected From',
      'User Type',
      'Collected At',
      'Collected Amount',
      'Payment Method',
      'Reference',
      'Collected By',
    ];
    const rows = collections.map((c, idx) => [
      idx + 1,
      c.driver_name,
      c.user_type,
      c.collected_at ? new Date(c.collected_at).toLocaleString() : '',
      c.amount,
      c.payment_method,
      c.reference || 'N/A',
      c.collected_by_name || 'Admin',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `driver-cash-collections-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <Banknote className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">{t('cash_collection')}</h1>
            <p className="text-xs text-slate-500">
              {t('cash_collection_desc')}
            </p>
          </div>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-amber-700">{t('cash_in_drivers_hands')}</span>
            <Wallet className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {formatPrice(summary.total_outstanding_cash ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">{t('collected_today')}</span>
            <CalendarDays className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {formatPrice(summary.total_collected_today ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">{t('total_collected')}</span>
            <Banknote className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {formatPrice(summary.total_collected_all_time ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">{t('transactions')}</span>
            <ReceiptText className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {summary.transactions_count ?? 0}
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span className="flex-1">{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="opacity-70 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Collect Cash Form (Deliveryman Only) */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Type <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              readOnly
              value="Deliveryman"
              className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-xs font-bold text-slate-700 outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Deliveryman <span className="text-rose-500">*</span>
            </label>
            <select
              value={form.driver_id}
              onChange={(e) => {
                const nextId = e.target.value;
                setForm((prev) => ({ ...prev, driver_id: nextId, amount: '' }));
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-orange-400"
            >
              <option value="">Select Deliveryman</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} — Cash in Hand: {formatPrice(d.cash_in_hand)}
                </option>
              ))}
            </select>
            {selectedDriver && (
              <p className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-500">
                  Available cash in hand:{' '}
                  <strong className="text-emerald-700">{formatPrice(selectedDriver.cash_in_hand)}</strong>
                </span>
                {selectedDriver.cash_in_hand > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, amount: String(selectedDriver.cash_in_hand) }))
                    }
                    className="font-bold text-sky-600 hover:underline"
                  >
                    Fill Full Amount
                  </button>
                )}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Method <span className="text-rose-500">*</span>
            </label>
            <input
              list="bitebox-cash-methods"
              value={form.payment_method}
              onChange={(e) => setForm((prev) => ({ ...prev, payment_method: e.target.value }))}
              placeholder="Ex: Cash"
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-orange-400"
            />
            <datalist id="bitebox-cash-methods">
              {METHODS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Reference</label>
            <input
              type="text"
              value={form.reference}
              onChange={(e) => setForm((prev) => ({ ...prev, reference: e.target.value }))}
              placeholder="Ex: Collect Cash"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-orange-400"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Amount <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              step="0.01"
              max={selectedDriver ? selectedDriver.cash_in_hand : undefined}
              value={form.amount}
              onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
              placeholder="Ex: 1000"
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-orange-400"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            {t('reset')}
          </button>
          <button
            type="submit"
            disabled={submitting || (selectedDriver && selectedDriver.cash_in_hand <= 0)}
            className="rounded-xl bg-sky-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t('saving') : t('collect_cash')}
          </button>
        </div>
      </form>

      {/* Transaction Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-extrabold text-slate-900">{t('transaction_table')}</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
              {collections.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSearch} className="flex items-center">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('search_by_reference')}
                className="w-48 rounded-l-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-sky-400 sm:w-56"
              />
              <button
                type="submit"
                className="rounded-r-xl border border-l-0 border-slate-200 bg-slate-100 px-3 py-1.5 text-slate-600 hover:bg-slate-200"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={collections.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {t('export')}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading transactions...</div>
        ) : collections.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No cash collection transactions yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                <tr>
                  <th className="px-4 py-3">SL</th>
                  <th className="px-4 py-3">Collected From</th>
                  <th className="px-4 py-3">User Type</th>
                  <th className="px-4 py-3">Collected At</th>
                  <th className="px-4 py-3">Collected Amount</th>
                  <th className="px-4 py-3">Payment Method</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {collections.map((c, idx) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-3 font-bold text-sky-700">{c.driver_name}</td>
                    <td className="px-4 py-3 text-slate-600">{c.user_type}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.collected_at ? new Date(c.collected_at).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-slate-900">
                      {formatPrice(c.amount)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{c.payment_method}</td>
                    <td className="px-4 py-3 text-slate-500">{c.reference || 'N/A'}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedTx(c)}
                        title="View Details"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Detail Modal */}
      {selectedTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setSelectedTx(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                Collection Receipt #{selectedTx.id}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Collected From</span>
                <span className="font-bold text-slate-900">{selectedTx.driver_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">User Type</span>
                <span className="font-semibold text-slate-700">{selectedTx.user_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Collected Amount</span>
                <span className="font-extrabold text-emerald-700">{formatPrice(selectedTx.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method</span>
                <span className="font-semibold text-slate-700">{selectedTx.payment_method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Reference</span>
                <span className="font-semibold text-slate-700">{selectedTx.reference || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Collected By</span>
                <span className="font-semibold text-slate-700">{selectedTx.collected_by_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Collected At</span>
                <span className="font-semibold text-slate-700">
                  {selectedTx.collected_at ? new Date(selectedTx.collected_at).toLocaleString() : '—'}
                </span>
              </div>
              {selectedTx.note && (
                <div className="rounded-xl bg-slate-50 p-3 text-slate-600">
                  <strong className="text-slate-800">Note:</strong> {selectedTx.note}
                </div>
              )}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
