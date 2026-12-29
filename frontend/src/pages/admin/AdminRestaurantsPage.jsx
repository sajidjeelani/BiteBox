import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, X, CheckCircle2, Store } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import BlockReasonModal from '../../components/BlockReasonModal';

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
  const { user } = useAuth();
  const isSuperAdmin = Boolean(user?.is_super_admin);
  const [restaurants, setRestaurants] = useState([]);
  const [blockTarget, setBlockTarget] = useState(null);
  const [cities, setCities] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [payModalRest, setPayModalRest] = useState(null);
  const [payForm, setPayForm] = useState({});
  const [savingPay, setSavingPay] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [restRes, pkgRes] = await Promise.all([
        api.get('/admin/restaurants'),
        api.get('/admin/packages', { params: { target_type: 'restaurant' } }),
      ]);
      setRestaurants(restRes.data?.data?.restaurants || []);
      setCities(restRes.data?.data?.cities || []);
      setPackages(pkgRes.data?.data || []);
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

  const openPayModal = (r) => {
    const ps = r.payment_settings || {};
    setPayForm({
      easypaisa_enabled: !!ps.easypaisa_enabled,
      easypaisa_account_title: ps.easypaisa_account_title || '',
      easypaisa_number: ps.easypaisa_number || '',
      easypaisa_qr_url: ps.easypaisa_qr_url || '',
      jazzcash_enabled: !!ps.jazzcash_enabled,
      jazzcash_account_title: ps.jazzcash_account_title || '',
      jazzcash_number: ps.jazzcash_number || '',
      jazzcash_qr_url: ps.jazzcash_qr_url || '',
      bank_enabled: !!ps.bank_enabled,
      bank_name: ps.bank_name || '',
      bank_account_title: ps.bank_account_title || '',
      bank_iban: ps.bank_iban || '',
      bank_qr_url: ps.bank_qr_url || '',
      payment_instructions: ps.payment_instructions || '',
    });
    setPayModalRest(r);
  };

  const handleSavePaySettings = async (e) => {
    e.preventDefault();
    if (!payModalRest) return;
    setSavingPay(true);
    try {
      await api.patch(`/admin/restaurants/${payModalRest.id}`, {
        payment_settings: payForm,
      });
      flash(`Saved direct payment details for ${payModalRest.name}.`);
      setPayModalRest(null);
      load();
    } catch (err) {
      flash(err.response?.data?.message || 'Could not save payment details.');
    } finally {
      setSavingPay(false);
    }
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
                  <th className="px-4 py-3 font-bold">Direct Pay</th>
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
                        value={r.package_id || ''}
                        onChange={(e) => {
                          const pkgId = e.target.value ? Number(e.target.value) : null;
                          if (pkgId) {
                            api.post(`/admin/packages/${pkgId}/assign-restaurant/${r.id}`).then(() => {
                              flash(`Updated package for ${r.name}.`);
                              load();
                            });
                          }
                        }}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700"
                      >
                        <option value="">{r.subscription_plan ? r.subscription_plan.toUpperCase() : 'No Package'}</option>
                        {packages.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-center font-bold">{r.orders_count}</td>
                    <td className="px-4 py-3 text-center font-bold">{r.menu_items_count}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePatch(r, { allow_direct_payment: !r.allow_direct_payment })}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            r.allow_direct_payment
                              ? 'bg-sky-100 text-sky-700 hover:bg-sky-200'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {r.allow_direct_payment ? 'Enabled' : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openPayModal(r)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Bank / QR
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          isSuperAdmin
                            ? setBlockTarget({
                                id: r.id,
                                name: r.name,
                                label: 'Restaurant',
                                willBlock: r.is_active,
                              })
                            : handlePatch(r, { is_active: !r.is_active })
                        }
                        className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                          r.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {r.is_active ? 'Active' : 'Blocked'}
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

      {payModalRest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <form onSubmit={handleSavePaySettings} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Direct Payment Details — {payModalRest.name}</h3>
                <p className="text-[11px] text-slate-500">Shown on Place Order page only when Direct Pay is Enabled.</p>
              </div>
              <button type="button" onClick={() => setPayModalRest(null)}><X className="h-4 w-4 text-slate-400" /></button>
            </div>

            {/* Easypaisa */}
            <div className="rounded-xl border border-slate-200 p-3 space-y-2">
              <label className="flex items-center gap-2 font-extrabold text-emerald-700">
                <input
                  type="checkbox"
                  checked={!!payForm.easypaisa_enabled}
                  onChange={(e) => setPayForm({ ...payForm, easypaisa_enabled: e.target.checked })}
                  className="accent-emerald-600"
                />
                Easypaisa Wallet
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <input placeholder="Account Title" value={payForm.easypaisa_account_title} onChange={(e) => setPayForm({ ...payForm, easypaisa_account_title: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5" />
                <input placeholder="Easypaisa Number" value={payForm.easypaisa_number} onChange={(e) => setPayForm({ ...payForm, easypaisa_number: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5" />
                <input placeholder="QR Code Image URL (optional)" value={payForm.easypaisa_qr_url} onChange={(e) => setPayForm({ ...payForm, easypaisa_qr_url: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5 sm:col-span-2" />
              </div>
            </div>

            {/* JazzCash */}
            <div className="rounded-xl border border-slate-200 p-3 space-y-2">
              <label className="flex items-center gap-2 font-extrabold text-rose-700">
                <input
                  type="checkbox"
                  checked={!!payForm.jazzcash_enabled}
                  onChange={(e) => setPayForm({ ...payForm, jazzcash_enabled: e.target.checked })}
                  className="accent-rose-600"
                />
                JazzCash Wallet
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <input placeholder="Account Title" value={payForm.jazzcash_account_title} onChange={(e) => setPayForm({ ...payForm, jazzcash_account_title: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5" />
                <input placeholder="JazzCash Number" value={payForm.jazzcash_number} onChange={(e) => setPayForm({ ...payForm, jazzcash_number: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5" />
                <input placeholder="QR Code Image URL (optional)" value={payForm.jazzcash_qr_url} onChange={(e) => setPayForm({ ...payForm, jazzcash_qr_url: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5 sm:col-span-2" />
              </div>
            </div>

            {/* Bank Transfer */}
            <div className="rounded-xl border border-slate-200 p-3 space-y-2">
              <label className="flex items-center gap-2 font-extrabold text-sky-700">
                <input
                  type="checkbox"
                  checked={!!payForm.bank_enabled}
                  onChange={(e) => setPayForm({ ...payForm, bank_enabled: e.target.checked })}
                  className="accent-sky-600"
                />
                Bank Account Transfer
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <input placeholder="Bank Name (e.g. Meezan, HBL)" value={payForm.bank_name} onChange={(e) => setPayForm({ ...payForm, bank_name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5" />
                <input placeholder="Account Title" value={payForm.bank_account_title} onChange={(e) => setPayForm({ ...payForm, bank_account_title: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5" />
                <input placeholder="IBAN / Account Number" value={payForm.bank_iban} onChange={(e) => setPayForm({ ...payForm, bank_iban: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5 sm:col-span-2" />
                <input placeholder="Bank QR Image URL (optional)" value={payForm.bank_qr_url} onChange={(e) => setPayForm({ ...payForm, bank_qr_url: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-1.5 sm:col-span-2" />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Payment Instructions (optional)</label>
              <textarea
                rows={2}
                placeholder="e.g. Share screenshot on WhatsApp after sending payment."
                value={payForm.payment_instructions}
                onChange={(e) => setPayForm({ ...payForm, payment_instructions: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayModalRest(null)} className="rounded-xl border border-slate-200 px-4 py-2 font-bold">Cancel</button>
              <button type="submit" disabled={savingPay} className="rounded-xl bg-sky-600 px-5 py-2 font-bold text-white hover:bg-sky-700">
                {savingPay ? 'Saving...' : 'Save Payment Details'}
              </button>
            </div>
          </form>
        </div>
      )}

      <BlockReasonModal
        target={blockTarget}
        onClose={() => setBlockTarget(null)}
        onConfirm={async (reason) => {
          if (!blockTarget) return;
          try {
            const res = await api.patch(`/admin/restaurants/${blockTarget.id}/block`, {
              blocked: blockTarget.willBlock,
              reason,
            });
            flash(res.data?.message || 'Restaurant status updated.');
            load();
          } catch (err) {
            flash(getApiErrorMessage(err));
          }
        }}
      />
    </div>
  );
}
