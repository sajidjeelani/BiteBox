import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, X, CheckCircle2, Store } from 'lucide-react';
import api from '../../services/api';

const EMPTY_FORM = {
  name: '',
  cuisine_type: '',
  city_id: '',
  phone: '',
  area: '',
  address: '',
  delivery_mode: 'bitebox_delivery',
  delivery_fee: 80,
  subscription_plan: 'free',
  commission_rate: 0,
  owner_name: '',
  owner_email: '',
  owner_password: '',
};

export default function AdminRestaurantsPage() {
  const [restaurants, setRestaurants] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/restaurants');
      setRestaurants(res.data?.data?.restaurants || []);
      setCities(res.data?.data?.cities || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/restaurants', {
        ...form,
        city_id: Number(form.city_id),
        delivery_fee: Number(form.delivery_fee || 80),
        commission_rate: Number(form.commission_rate || 0),
      });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      flash('Restaurant and vendor login account registered.');
      load();
    } catch (err) {
      flash(err.response?.data?.message || 'Could not register restaurant.');
    } finally {
      setSaving(false);
    }
  };

  const handlePatch = async (r, patch) => {
    await api.patch(`/admin/restaurants/${r.id}`, patch);
    flash(`Updated ${r.name}.`);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Restaurants & Subscriptions</h1>
          <p className="text-xs text-slate-500">
            Super Admin only: register new restaurants, provision owner logins, and manage plans.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({ ...EMPTY_FORM, city_id: cities[0]?.id || '' });
            setModalOpen(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" />
          Register Restaurant
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading restaurants...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Restaurant</th>
                  <th className="px-4 py-3 font-bold">Owner Account</th>
                  <th className="px-4 py-3 font-bold">Subscription</th>
                  <th className="px-4 py-3 font-bold text-center">Orders</th>
                  <th className="px-4 py-3 font-bold text-center">Items</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {restaurants.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link to={`/restaurants/${r.slug}`} className="font-extrabold text-slate-900 hover:text-orange-600">
                        {r.name}
                      </Link>
                      <div className="text-[10px] text-slate-500">{r.cuisine_type} • {r.area}, {r.city}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{r.owner?.name}</div>
                      <div className="text-[10px] text-slate-500">{r.owner?.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={r.subscription_plan}
                        onChange={(e) => handlePatch(r, { subscription_plan: e.target.value })}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-bold uppercase text-indigo-700"
                      >
                        <option value="free">Free</option>
                        <option value="starter">Starter</option>
                        <option value="pro">Pro</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-center font-bold">{r.orders_count}</td>
                    <td className="px-4 py-3 text-center font-bold">{r.menu_items_count}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handlePatch(r, { is_active: !r.is_active })}
                        className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                          r.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {r.is_active ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <form onSubmit={handleCreate} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-orange-500" />
                <h3 className="text-base font-extrabold text-slate-900">Register New Restaurant</h3>
              </div>
              <button type="button" onClick={() => setModalOpen(false)}><X className="h-4 w-4 text-slate-400" /></button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Restaurant Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              <input placeholder="Cuisine Type (e.g. BBQ, Pizza)" value={form.cuisine_type} onChange={(e) => setForm({ ...form, cuisine_type: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              <select required value={form.city_id} onChange={(e) => setForm({ ...form, city_id: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2">
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input required placeholder="Restaurant Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              <input placeholder="Area (e.g. Military Road)" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              <input required placeholder="Street Address *" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              <select value={form.subscription_plan} onChange={(e) => setForm({ ...form, subscription_plan: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2">
                <option value="free">Plan: Free</option>
                <option value="starter">Plan: Starter</option>
                <option value="pro">Plan: Pro</option>
              </select>
              <input type="number" min="0" max="50" placeholder="Commission %" value={form.commission_rate} onChange={(e) => setForm({ ...form, commission_rate: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="mb-2 font-extrabold text-slate-900">Vendor Owner Login Account</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input required placeholder="Owner Full Name *" value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
                <input required type="email" placeholder="Owner Email *" value={form.owner_email} onChange={(e) => setForm({ ...form, owner_email: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
                <input required type="password" minLength={6} placeholder="Temporary Password *" value={form.owner_password} onChange={(e) => setForm({ ...form, owner_password: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 sm:col-span-2" />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-xl bg-orange-500 px-5 py-2 font-bold text-white">{saving ? 'Creating...' : 'Register Restaurant'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
