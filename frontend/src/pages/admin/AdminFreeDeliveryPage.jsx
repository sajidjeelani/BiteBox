import { useEffect, useState } from 'react';
import { Truck, Plus, Edit2, Trash2, Power, X, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const EMPTY_FORM = {
  title: '',
  description: '',
  audience: 'all',
  target_user_ids: '',
  restaurant_scope: 'all',
  restaurant_ids: [],
  city_ids: [],
  delivery_zones: '',
  min_order_amount: '0',
  max_distance_km: '',
  usage_limit_total: '',
  starts_at: '',
  expires_at: '',
  is_active: true,
};

export default function AdminFreeDeliveryPage() {
  const [offers, setOffers] = useState([]);
  const [cities, setCities] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [oRes, cRes, rRes] = await Promise.all([
        api.get('/admin/free-delivery-offers'),
        api.get('/admin/cities').catch(() => ({ data: { data: [] } })),
        api.get('/admin/restaurants').catch(() => ({ data: { data: [] } })),
      ]);
      setOffers(oRes.data?.data || []);
      setCities(Array.isArray(cRes.data?.data) ? cRes.data.data : []);
      const rList = rRes.data?.data?.restaurants || rRes.data?.data || [];
      setRestaurants(Array.isArray(rList) ? rList : []);
    } catch {
      showToast('Failed to load free delivery offers.', 'error');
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

  const openEdit = (o) => {
    setEditing(o);
    setForm({
      title: o.title || '',
      description: o.description || '',
      audience: o.audience || 'all',
      target_user_ids: Array.isArray(o.target_user_ids) ? o.target_user_ids.join(', ') : '',
      restaurant_scope: o.restaurant_scope || 'all',
      restaurant_ids: Array.isArray(o.restaurant_ids) ? o.restaurant_ids : [],
      city_ids: Array.isArray(o.city_ids) ? o.city_ids : [],
      delivery_zones: Array.isArray(o.delivery_zones) ? o.delivery_zones.join(', ') : '',
      min_order_amount: o.min_order_amount ?? '0',
      max_distance_km: o.max_distance_km ?? '',
      usage_limit_total: o.usage_limit_total ?? '',
      starts_at: o.starts_at ? o.starts_at.slice(0, 16) : '',
      expires_at: o.expires_at ? o.expires_at.slice(0, 16) : '',
      is_active: Boolean(o.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        target_user_ids:
          form.audience === 'specific'
            ? form.target_user_ids
                .split(',')
                .map((x) => Number(x.trim()))
                .filter((n) => Number.isFinite(n) && n > 0)
            : [],
        delivery_zones: form.delivery_zones
          ? form.delivery_zones.split(',').map((z) => z.trim()).filter(Boolean)
          : [],
        min_order_amount: Number(form.min_order_amount || 0),
        max_distance_km: form.max_distance_km === '' ? null : Number(form.max_distance_km),
        usage_limit_total: form.usage_limit_total === '' ? null : Number(form.usage_limit_total),
        starts_at: form.starts_at || null,
        expires_at: form.expires_at || null,
      };
      if (editing) {
        await api.put(`/admin/free-delivery-offers/${editing.id}`, payload);
        showToast('Offer updated.');
      } else {
        await api.post('/admin/free-delivery-offers', payload);
        showToast('Free delivery offer created.');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save offer.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (o) => {
    try {
      await api.patch(`/admin/free-delivery-offers/${o.id}/toggle`);
      showToast(o.is_active ? 'Offer paused.' : 'Offer activated.');
      loadData();
    } catch {
      showToast('Failed to toggle offer.', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/free-delivery-offers/${id}`);
      showToast('Offer deleted.');
      loadData();
    } catch {
      showToast('Failed to delete offer.', 'error');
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
          <h1 className="text-2xl font-extrabold text-slate-900">Free Delivery Offers</h1>
          <p className="mt-1 text-sm text-slate-500">
            Funding policy: <strong>Platform</strong> covers BiteBox Fleet free delivery; <strong>Restaurant</strong> covers Own Delivery orders automatically.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" /> Add Free Delivery Offer
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {loading ? (
          <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading offers...
          </div>
        ) : offers.length === 0 ? (
          <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Truck className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">No free delivery offers yet</p>
          </div>
        ) : (
          offers.map((o) => (
            <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-slate-900">{o.title}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        o.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {o.is_active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </div>
                  {o.description && <p className="mt-1 text-xs text-slate-500">{o.description}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => handleToggle(o)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-600">
                    <Power className="h-4 w-4" />
                  </button>
                  <button onClick={() => openEdit(o)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-orange-600">
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDelete(o.id)} className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1">Min Order: Rs. {Number(o.min_order_amount || 0)}</span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1">Max Dist: {o.max_distance_km ? `${o.max_distance_km} km` : 'Any'}</span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1">Used: {o.used_count || 0} / {o.usage_limit_total || '∞'}</span>
                <span className="rounded-lg bg-orange-50 px-2.5 py-1 text-orange-700 capitalize">Audience: {o.audience}</span>
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700 capitalize">Restaurants: {o.restaurant_scope}</span>
              </div>
              <p className="mt-3 text-[11px] text-slate-400">
                Funding: Platform covers BiteBox Fleet • Restaurant covers Own Delivery
              </p>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                {editing ? 'Edit Free Delivery Offer' : 'New Free Delivery Offer'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600">Offer Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Free Delivery on Rs. 1,000+ in Sukkur"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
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
                  <label className="text-xs font-bold text-slate-600">Max Distance (km)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={form.max_distance_km}
                    onChange={(e) => setForm({ ...form, max_distance_km: e.target.value })}
                    placeholder="Any"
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
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Delivery Zones (comma-separated)</label>
                  <input
                    value={form.delivery_zones}
                    onChange={(e) => setForm({ ...form, delivery_zones: e.target.value })}
                    placeholder="Military Road, Workshop Road"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Cities (optional)</label>
                  <select
                    multiple
                    value={form.city_ids.map(String)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        city_ids: Array.from(e.target.selectedOptions, (o) => Number(o.value)),
                      })
                    }
                    className="mt-1 h-20 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Restaurants Scope</label>
                  <select
                    value={form.restaurant_scope}
                    onChange={(e) => setForm({ ...form, restaurant_scope: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="all">All Restaurants</option>
                    <option value="selected">Selected Restaurants</option>
                  </select>
                </div>
                {form.restaurant_scope === 'selected' && (
                  <div>
                    <label className="text-xs font-bold text-slate-600">Select Restaurants</label>
                    <select
                      multiple
                      value={form.restaurant_ids.map(String)}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          restaurant_ids: Array.from(e.target.selectedOptions, (o) => Number(o.value)),
                        })
                      }
                      className="mt-1 h-20 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      {restaurants.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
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
              <div className="flex justify-end gap-2 pt-4">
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
                  {saving ? 'Saving...' : 'Save Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
