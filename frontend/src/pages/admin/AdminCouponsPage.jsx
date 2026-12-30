import { useEffect, useState } from 'react';
import {
  Tag,
  Plus,
  Edit2,
  Trash2,
  Power,
  X,
  History,
  CheckCircle2,
  AlertCircle,
  Truck,
  Percent,
  DollarSign,
} from 'lucide-react';
import api from '../../services/api';

const EMPTY_FORM = {
  code: '',
  title: '',
  description: '',
  scope: 'platform',
  restaurant_id: '',
  funding_source: 'platform',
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

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [stats, setStats] = useState({ total_coupons: 0, active_coupons: 0, total_uses: 0, total_discount_given: 0 });
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [usageModal, setUsageModal] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [cRes, rRes] = await Promise.all([
        api.get('/admin/coupons'),
        api.get('/admin/restaurants').catch(() => ({ data: { data: [] } })),
      ]);
      const data = cRes.data?.data || {};
      setCoupons(data.coupons || []);
      setStats(data.stats || { total_coupons: 0, active_coupons: 0, total_uses: 0, total_discount_given: 0 });
      const rList = rRes.data?.data?.restaurants || rRes.data?.data || [];
      setRestaurants(Array.isArray(rList) ? rList : []);
    } catch {
      showToast('Failed to load coupons.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      code: c.code || '',
      title: c.title || '',
      description: c.description || '',
      scope: c.scope || 'platform',
      restaurant_id: c.restaurant_id ? String(c.restaurant_id) : '',
      funding_source: c.funding_source || 'platform',
      audience: c.audience || 'all',
      target_user_ids: Array.isArray(c.target_user_ids) ? c.target_user_ids.join(', ') : '',
      is_public: Boolean(c.is_public),
      discount_type: c.discount_type || 'percentage',
      discount_value: c.discount_value ?? '',
      min_order_amount: c.min_order_amount ?? '0',
      max_discount_amount: c.max_discount_amount ?? '',
      usage_limit_total: c.usage_limit_total ?? '',
      usage_limit_per_user: c.usage_limit_per_user ?? '',
      starts_at: c.starts_at ? c.starts_at.slice(0, 16) : '',
      expires_at: c.expires_at ? c.expires_at.slice(0, 16) : '',
      is_active: Boolean(c.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        restaurant_id: form.scope === 'restaurant' && form.restaurant_id ? Number(form.restaurant_id) : null,
        target_user_ids:
          form.audience === 'specific'
            ? form.target_user_ids
                .split(',')
                .map((x) => Number(x.trim()))
                .filter((n) => Number.isFinite(n) && n > 0)
            : [],
        discount_value: form.discount_type === 'free_delivery' ? 0 : Number(form.discount_value || 0),
        min_order_amount: Number(form.min_order_amount || 0),
        max_discount_amount: form.max_discount_amount === '' ? null : Number(form.max_discount_amount),
        usage_limit_total: form.usage_limit_total === '' ? null : Number(form.usage_limit_total),
        usage_limit_per_user: form.usage_limit_per_user === '' ? null : Number(form.usage_limit_per_user),
        starts_at: form.starts_at || null,
        expires_at: form.expires_at || null,
      };
      if (editing) {
        await api.put(`/admin/coupons/${editing.id}`, payload);
        showToast('Coupon updated successfully.');
      } else {
        await api.post('/admin/coupons', payload);
        showToast('Coupon created successfully.');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save coupon.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (c) => {
    try {
      await api.patch(`/admin/coupons/${c.id}/toggle`);
      showToast(c.is_active ? 'Coupon deactivated.' : 'Coupon activated.');
      loadData();
    } catch {
      showToast('Failed to update status.', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/coupons/${id}`);
      showToast('Coupon deleted.');
      setConfirmDelete(null);
      loadData();
    } catch {
      showToast('Failed to delete coupon.', 'error');
    }
  };

  const openUsages = async (c) => {
    try {
      const res = await api.get(`/admin/coupons/${c.id}/usages`);
      setUsageModal(res.data?.data || { coupon: c, usages: [] });
    } catch {
      showToast('Failed to load usage history.', 'error');
    }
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
          <h1 className="text-2xl font-extrabold text-slate-900">Coupons & Promo Codes</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create platform-wide, restaurant-specific, customer-specific, and free delivery coupons. Only 1 promotion applies per order (highest discount wins).
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" /> Add Coupon
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Total Coupons</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.total_coupons}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Active Coupons</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{stats.active_coupons}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Total Redemptions</p>
          <p className="mt-1 text-2xl font-extrabold text-orange-600">{stats.total_uses}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Discount Given</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            Rs. {Number(stats.total_discount_given || 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Coupons List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading coupons...</div>
        ) : coupons.length === 0 ? (
          <div className="p-10 text-center">
            <Tag className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">No coupons yet</p>
            <p className="text-xs text-slate-500">Click "Add Coupon" to launch your first offer.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Code / Title</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Scope & Funding</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                          {c.code}
                        </span>
                        {c.is_public ? (
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">Public</span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">Private</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-700">{c.title}</p>
                      <p className="text-[11px] text-slate-400">
                        Min Rs. {Number(c.min_order_amount || 0).toLocaleString()}
                        {c.expires_at ? ` • Ends ${new Date(c.expires_at).toLocaleDateString()}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-xl bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">
                        {c.discount_type === 'free_delivery' ? (
                          <>
                            <Truck className="h-3.5 w-3.5" /> Free Delivery
                          </>
                        ) : c.discount_type === 'percentage' ? (
                          <>
                            <Percent className="h-3.5 w-3.5" /> {Number(c.discount_value)}% Off
                          </>
                        ) : (
                          <>
                            <DollarSign className="h-3.5 w-3.5" /> Rs. {Number(c.discount_value)} Off
                          </>
                        )}
                      </span>
                      {c.max_discount_amount && (
                        <p className="mt-1 text-[11px] text-slate-400">Cap: Rs. {Number(c.max_discount_amount)}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-slate-800">
                        {c.scope === 'platform' ? 'Platform-Wide' : c.restaurant?.name || `Restaurant #${c.restaurant_id}`}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Funded by: <strong className="capitalize">{c.funding_source}</strong> • Audience: <span className="capitalize">{c.audience}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {c.used_count || 0} / {c.usage_limit_total || '∞'}
                      <p className="text-[11px] font-normal text-slate-400">
                        Per user: {c.usage_limit_per_user || '∞'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {c.is_active ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => openUsages(c)} title="Usage History" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                          <History className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleToggle(c)} title="Toggle Active" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-emerald-600">
                          <Power className="h-4 w-4" />
                        </button>
                        <button onClick={() => openEdit(c)} title="Edit" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-orange-600">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => setConfirmDelete(c)} title="Delete" className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editing ? 'Edit Coupon' : 'Create New Coupon'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Coupon Code *</label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="SUKKUR20"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="20% Off Weekend Special"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Discount Type *</label>
                  <select
                    value={form.discount_type}
                    onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (Rs.)</option>
                    <option value="free_delivery">Free Delivery</option>
                  </select>
                </div>
                {form.discount_type !== 'free_delivery' && (
                  <div>
                    <label className="text-xs font-bold text-slate-600">Discount Value *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={form.discount_value}
                      onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                )}
                <div>
                  <label className="text-xs font-bold text-slate-600">Max Discount Cap (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.max_discount_amount}
                    onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
                    placeholder="Optional"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">Scope</label>
                  <select
                    value={form.scope}
                    onChange={(e) => setForm({ ...form, scope: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="platform">Platform-Wide</option>
                    <option value="restaurant">Specific Restaurant</option>
                  </select>
                </div>
                {form.scope === 'restaurant' && (
                  <div>
                    <label className="text-xs font-bold text-slate-600">Restaurant *</label>
                    <select
                      required
                      value={form.restaurant_id}
                      onChange={(e) => setForm({ ...form, restaurant_id: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <option value="">Select restaurant</option>
                      {restaurants.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="text-xs font-bold text-slate-600">Funded By</label>
                  <select
                    value={form.funding_source}
                    onChange={(e) => setForm({ ...form, funding_source: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="platform">Platform</option>
                    <option value="restaurant">Restaurant</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                <div>
                  <label className="text-xs font-bold text-slate-600">Total Usage Limit</label>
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
                  <label className="text-xs font-bold text-slate-600">Limit Per Customer</label>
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Audience</label>
                  <select
                    value={form.audience}
                    onChange={(e) => setForm({ ...form, audience: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="all">All Customers</option>
                    <option value="specific">Specific Customer IDs</option>
                  </select>
                </div>
                {form.audience === 'specific' && (
                  <div>
                    <label className="text-xs font-bold text-slate-600">Customer User IDs (comma-separated)</label>
                    <input
                      value={form.target_user_ids}
                      onChange={(e) => setForm({ ...form, target_user_ids: e.target.value })}
                      placeholder="4, 12, 18"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-6 pt-1 text-sm">
                {form.audience === 'all' && (
                  <label className="flex items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.is_public}
                      onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
                      className="rounded border-slate-300 text-orange-500"
                    />
                    Show publicly on restaurant page
                  </label>
                )}
                <label className="flex items-center gap-2 font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="rounded border-slate-300 text-orange-500"
                  />
                  Active immediately
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Usage History Modal */}
      {usageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                Usage History: {usageModal.coupon?.code}
              </h2>
              <button onClick={() => setUsageModal(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {(usageModal.usages || []).length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No redemptions recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-bold text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Order</th>
                    <th className="px-3 py-2">Customer</th>
                    <th className="px-3 py-2">Discount</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usageModal.usages.map((u) => (
                    <tr key={u.id}>
                      <td className="px-3 py-2 font-semibold">{u.order?.order_number || `#${u.order_id}`}</td>
                      <td className="px-3 py-2">{u.user?.name || `User #${u.user_id}`}</td>
                      <td className="px-3 py-2 font-bold text-orange-600">Rs. {Number(u.discount_amount).toLocaleString()}</td>
                      <td className="px-3 py-2 capitalize">{u.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-extrabold text-slate-900">Delete coupon {confirmDelete.code}?</h3>
            <p className="mt-1 text-xs text-slate-500">This action cannot be undone.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setConfirmDelete(null)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700">
                Cancel
              </button>
              <button onClick={() => handleDelete(confirmDelete.id)} className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
