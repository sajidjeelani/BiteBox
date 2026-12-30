import { useEffect, useState } from 'react';
import {
  Tag,
  Plus,
  Edit2,
  Trash2,
  Power,
  X,
  CheckCircle2,
  AlertCircle,
  Percent,
} from 'lucide-react';
import api from '../../services/api';

const EMPTY_COUPON = {
  code: '',
  title: '',
  description: '',
  audience: 'all',
  target_user_ids: '',
  is_public: true,
  discount_type: 'percentage',
  discount_value: '',
  min_order_amount: '0',
  max_discount_amount: '',
  usage_limit_total: '',
  usage_limit_per_user: '1',
  starts_at: '',
  expires_at: '',
  is_active: true,
};

export default function VendorCouponsPage() {
  const [tab, setTab] = useState('coupons');
  const [coupons, setCoupons] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);

  // Bulk food item discount state
  const [applyTo, setApplyTo] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [discType, setDiscType] = useState('percentage');
  const [discValue, setDiscValue] = useState('');
  const [discStart, setDiscStart] = useState('');
  const [discEnd, setDiscEnd] = useState('');

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, mRes] = await Promise.all([
        api.get('/vendor/coupons'),
        api.get('/vendor/menu'),
      ]);
      setCoupons(cRes.data?.data || []);
      setMenuItems(mRes.data?.data?.items || []);
    } catch {
      showToast('Failed to load promotions.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        target_user_ids:
          form.audience === 'specific'
            ? form.target_user_ids
                .split(',')
                .map((x) => Number(x.trim()))
                .filter((n) => Number.isFinite(n) && n > 0)
            : [],
        discount_value: Number(form.discount_value || 0),
        min_order_amount: Number(form.min_order_amount || 0),
        max_discount_amount: form.max_discount_amount === '' ? null : Number(form.max_discount_amount),
        usage_limit_total: form.usage_limit_total === '' ? null : Number(form.usage_limit_total),
        usage_limit_per_user: form.usage_limit_per_user === '' ? null : Number(form.usage_limit_per_user),
        starts_at: form.starts_at || null,
        expires_at: form.expires_at || null,
      };
      if (editing) {
        await api.put(`/vendor/coupons/${editing.id}`, payload);
        showToast('Coupon updated!');
      } else {
        await api.post('/vendor/coupons', payload);
        showToast('Coupon created and is now live!');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save coupon.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkDiscount = async (discountActive) => {
    if (applyTo === 'selected' && selectedIds.length === 0) {
      showToast('Select at least one food item.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/vendor/items/bulk-discount', {
        apply_to: applyTo,
        item_ids: applyTo === 'selected' ? selectedIds : undefined,
        discount_type: discountActive ? discType : null,
        discount_value: discountActive ? Number(discValue || 0) : null,
        discount_starts_at: discountActive && discStart ? discStart : null,
        discount_expires_at: discountActive && discEnd ? discEnd : null,
        discount_active: discountActive,
      });
      showToast(res.data?.message || 'Updated food item discounts.');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update discounts.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleItemSelection = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed right-5 top-5 z-50 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          {toast.msg}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Discounts & Coupons</h1>
          <p className="mt-1 text-sm text-slate-500">
            Your coupons and food item discounts go live immediately (no admin approval needed). Only 1 promotion applies per order.
          </p>
        </div>
        {tab === 'coupons' && (
          <button
            onClick={() => {
              setEditing(null);
              setForm(EMPTY_COUPON);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" /> Create Coupon
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1">
        <button
          onClick={() => setTab('coupons')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'coupons' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Tag className="h-4 w-4" /> My Coupons ({coupons.length})
        </button>
        <button
          onClick={() => setTab('items')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'items' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Percent className="h-4 w-4" /> Food Item Discounts ({menuItems.length})
        </button>
      </div>

      {tab === 'coupons' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {loading ? (
            <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading coupons...
            </div>
          ) : coupons.length === 0 ? (
            <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No restaurant coupons yet. Click "Create Coupon" to attract more orders!
            </div>
          ) : (
            coupons.map((c) => (
              <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                        {c.code}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {c.is_active ? 'LIVE' : 'PAUSED'}
                      </span>
                      {c.is_public ? (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">Public</span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">Private</span>
                      )}
                    </div>
                    <h3 className="mt-2 font-extrabold text-slate-900">{c.title}</h3>
                    <p className="mt-1 text-xs font-bold text-orange-600">
                      {c.discount_type === 'percentage'
                        ? `${Number(c.discount_value)}% Off`
                        : `Rs. ${Number(c.discount_value)} Off`}{' '}
                      • Min Rs. {Number(c.min_order_amount || 0)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Used: {c.used_count || 0} / {c.usage_limit_total || '∞'} • Per user: {c.usage_limit_per_user || '∞'}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={async () => {
                        await api.patch(`/vendor/coupons/${c.id}/toggle`);
                        loadData();
                      }}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-600"
                    >
                      <Power className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        setEditing(c);
                        setForm({
                          ...EMPTY_COUPON,
                          ...c,
                          target_user_ids: Array.isArray(c.target_user_ids) ? c.target_user_ids.join(', ') : '',
                          starts_at: c.starts_at ? c.starts_at.slice(0, 16) : '',
                          expires_at: c.expires_at ? c.expires_at.slice(0, 16) : '',
                        });
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-orange-600"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await api.delete(`/vendor/coupons/${c.id}`);
                        showToast('Coupon deleted.');
                        loadData();
                      }}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Bulk discount panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">Apply Food Item Discount</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="text-xs font-bold text-slate-600">Apply To</label>
                <select
                  value={applyTo}
                  onChange={(e) => setApplyTo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="all">All Food Items</option>
                  <option value="selected">Selected Items ({selectedIds.length})</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Discount Type</label>
                <select
                  value={discType}
                  onChange={(e) => setDiscType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed (Rs.)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Value</label>
                <input
                  type="number"
                  min="0"
                  value={discValue}
                  onChange={(e) => setDiscValue(e.target.value)}
                  placeholder="15"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-end gap-2">
                <button
                  disabled={saving}
                  onClick={() => handleBulkDiscount(true)}
                  className="flex-1 rounded-xl bg-orange-500 px-3 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  Apply Live
                </button>
                <button
                  disabled={saving}
                  onClick={() => handleBulkDiscount(false)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Remove
                </button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-600">Start Date (optional)</label>
                <input
                  type="datetime-local"
                  value={discStart}
                  onChange={(e) => setDiscStart(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Expiry Date (optional)</label>
                <input
                  type="datetime-local"
                  value={discEnd}
                  onChange={(e) => setDiscEnd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Menu Items list */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {menuItems.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => applyTo === 'selected' && toggleItemSelection(item.id)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    checked ? 'border-orange-500 bg-orange-50' : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">{item.name}</p>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        {item.has_discount ? (
                          <>
                            <span className="font-extrabold text-orange-600">
                              Rs. {Number(item.effective_price).toLocaleString()}
                            </span>
                            <span className="text-slate-400 line-through">
                              Rs. {Number(item.price).toLocaleString()}
                            </span>
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              -{item.discount_percent}%
                            </span>
                          </>
                        ) : (
                          <span className="font-semibold text-slate-600">
                            Rs. {Number(item.price).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    {applyTo === 'selected' && (
                      <input type="checkbox" checked={checked} readOnly className="mt-1 rounded text-orange-500" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create / Edit Coupon Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editing ? 'Edit Coupon' : 'Create Restaurant Coupon'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCoupon} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Code *</label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="SAVE15"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="15% Off Dinner"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Type</label>
                  <select
                    value={form.discount_type}
                    onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (Rs.)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Value *</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.discount_value}
                    onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Min Order (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.min_order_amount}
                    onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Total Limit</label>
                  <input
                    type="number"
                    min="1"
                    value={form.usage_limit_total}
                    onChange={(e) => setForm({ ...form, usage_limit_total: e.target.value })}
                    placeholder="Unlimited"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Per Customer Limit</label>
                  <input
                    type="number"
                    min="1"
                    value={form.usage_limit_per_user}
                    onChange={(e) => setForm({ ...form, usage_limit_per_user: e.target.value })}
                    placeholder="Unlimited"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Start Date</label>
                  <input
                    type="datetime-local"
                    value={form.starts_at}
                    onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Expiry Date</label>
                  <input
                    type="datetime-local"
                    value={form.expires_at}
                    onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_public}
                  onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
                  className="rounded text-orange-500"
                />
                Show publicly on my restaurant page
              </label>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save & Go Live'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
