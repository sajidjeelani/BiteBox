import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Package as PackageIcon,
  Store,
  Bike,
  UserCheck,
} from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';

const EMPTY_FORM = (targetType) => ({
  name: '',
  target_type: targetType,
  price: 0,
  duration_days: 30,
  commission_rate: 0,
  max_limit: '',
  max_orders: '',
  max_menu_items: '',
  web_portal_access: true,
  order_notifications: true,
  cod_payout_label: 'Instant Cash receive on COD Order delivery',
  digital_payout_days: 0,
  is_trial: false,
  requires_cnic: false,
  description: '',
  features_text: '',
  is_active: true,
  sort_order: 0,
});

export default function AdminPackagesPage() {
  const { formatPrice } = useSettings();
  const [tab, setTab] = useState('restaurant');
  const [packages, setPackages] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM('restaurant'));
  const [saving, setSaving] = useState(false);

  const [assignPkg, setAssignPkg] = useState(null);
  const [assignTargetId, setAssignTargetId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(null);

  const flash = (msg, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 4000);
    } else {
      setNotice(msg);
      setTimeout(() => setNotice(''), 3500);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pkgRes, restRes, drvRes] = await Promise.all([
        api.get('/admin/packages'),
        api.get('/admin/restaurants'),
        api.get('/admin/drivers'),
      ]);
      setPackages(pkgRes.data?.data || []);
      setRestaurants(restRes.data?.data?.restaurants || []);
      setDrivers(drvRes.data?.data || []);
    } catch {
      flash('Could not load packages.', true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const visiblePackages = packages.filter((p) => p.target_type === tab);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM(tab));
    setModalOpen(true);
  };

  const openEdit = (pkg) => {
    setEditing(pkg);
    setForm({
      name: pkg.name,
      target_type: pkg.target_type,
      price: pkg.price,
      duration_days: pkg.duration_days ?? 30,
      commission_rate: pkg.commission_rate ?? 0,
      max_limit: pkg.max_limit ?? '',
      max_orders: pkg.max_orders ?? '',
      max_menu_items: pkg.max_menu_items ?? '',
      web_portal_access: pkg.web_portal_access !== false,
      order_notifications: pkg.order_notifications !== false,
      cod_payout_label: pkg.cod_payout_label || 'Instant Cash receive on COD Order delivery',
      digital_payout_days: pkg.digital_payout_days ?? 0,
      is_trial: Boolean(pkg.is_trial),
      requires_cnic: Boolean(pkg.requires_cnic),
      description: pkg.description || '',
      features_text: (pkg.features || []).join('\n'),
      is_active: pkg.is_active,
      sort_order: pkg.sort_order ?? 0,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      target_type: form.target_type,
      price: Number(form.price || 0),
      duration_days: Number(form.duration_days || 0),
      commission_rate: Number(form.commission_rate || 0),
      max_limit: form.max_orders === '' ? null : Number(form.max_orders),
      max_orders: form.max_orders === '' ? null : Number(form.max_orders),
      max_menu_items:
        form.target_type === 'restaurant'
          ? form.max_menu_items === ''
            ? null
            : Number(form.max_menu_items)
          : null,
      web_portal_access: Boolean(form.web_portal_access),
      order_notifications: Boolean(form.order_notifications),
      cod_payout_label: form.cod_payout_label.trim() || 'Instant Cash receive on COD Order delivery',
      digital_payout_days: Number(form.digital_payout_days || 0),
      is_trial: Boolean(form.is_trial),
      requires_cnic: Boolean(form.requires_cnic),
      description: form.description.trim() || null,
      features: form.features_text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      is_active: Boolean(form.is_active),
      sort_order: Number(form.sort_order || 0),
    };

    try {
      if (editing) {
        await api.put(`/admin/packages/${editing.id}`, payload);
        flash(`Updated package "${payload.name}".`);
      } else {
        await api.post('/admin/packages', payload);
        flash(`Created package "${payload.name}".`);
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      flash(err.response?.data?.message || 'Failed to save package.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkg) => {
    try {
      await api.delete(`/admin/packages/${pkg.id}`);
      setConfirmDelete(null);
      flash(`Deleted package "${pkg.name}".`);
      loadAll();
    } catch (err) {
      flash(err.response?.data?.message || 'Failed to delete package.', true);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignPkg || !assignTargetId) return;
    setAssigning(true);
    try {
      if (assignPkg.target_type === 'restaurant') {
        await api.post(`/admin/packages/${assignPkg.id}/assign-restaurant/${assignTargetId}`);
      } else {
        await api.post(`/admin/packages/${assignPkg.id}/assign-driver/${assignTargetId}`);
      }
      flash(`Assigned "${assignPkg.name}" package successfully.`);
      setAssignPkg(null);
      setAssignTargetId('');
      loadAll();
    } catch (err) {
      flash(err.response?.data?.message || 'Could not assign package.', true);
    } finally {
      setAssigning(false);
    }
  };

  const restCount = packages.filter((p) => p.target_type === 'restaurant').length;
  const drvCount = packages.filter((p) => p.target_type === 'deliveryman').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Packages &amp; Plans</h1>
          <p className="text-xs text-slate-500">
            Create dynamic packages for restaurants and deliverymen. Only admins can assign packages.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" />
          Add {tab === 'restaurant' ? 'Restaurant' : 'Deliveryman'} Package
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setTab('restaurant')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'restaurant'
              ? 'bg-orange-500 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Store className="h-3.5 w-3.5" />
          Restaurant Packages ({restCount})
        </button>
        <button
          type="button"
          onClick={() => setTab('deliveryman')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            tab === 'deliveryman'
              ? 'bg-orange-500 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Bike className="h-3.5 w-3.5" />
          Deliveryman Packages ({drvCount})
        </button>
      </div>

      {/* Packages Grid */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading packages...
        </div>
      ) : visiblePackages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <PackageIcon className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-700">
            No {tab === 'restaurant' ? 'restaurant' : 'deliveryman'} packages yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Click the button above to create your first dynamic package.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visiblePackages.map((pkg) => (
            <div
              key={pkg.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-orange-300"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-slate-900">{pkg.name}</h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        pkg.is_active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {pkg.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                    {pkg.duration_days > 0 ? `${pkg.duration_days} days cycle` : 'Unlimited duration'}
                  </p>
                </div>
                <span className="rounded-xl bg-orange-50 px-2.5 py-1 text-xs font-extrabold text-orange-600">
                  {pkg.assigned_count} assigned
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-slate-900">
                  {Number(pkg.price) === 0 ? 'Free' : formatPrice(pkg.price)}
                </span>
                {Number(pkg.price) > 0 && pkg.duration_days > 0 && (
                  <span className="text-xs font-semibold text-slate-400">
                    / {pkg.duration_days}d
                  </span>
                )}
              </div>

              {pkg.description && (
                <p className="mt-2 text-xs text-slate-600">{pkg.description}</p>
              )}

              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                <span className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700">
                  Commission: {pkg.commission_rate}%
                </span>
                <span className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700">
                  Max Orders:{' '}
                  {(pkg.max_orders ?? pkg.max_limit) !== null && (pkg.max_orders ?? pkg.max_limit) !== undefined
                    ? (pkg.max_orders ?? pkg.max_limit)
                    : 'Unlimited'}
                </span>
                {tab === 'restaurant' && (
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-slate-700">
                    Max Menu Items:{' '}
                    {pkg.max_menu_items !== null && pkg.max_menu_items !== undefined
                      ? pkg.max_menu_items
                      : 'Unlimited'}
                  </span>
                )}
              </div>

              {pkg.features?.length > 0 && (
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  {pkg.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-4 mt-5">
                <button
                  type="button"
                  onClick={() => {
                    setAssignPkg(pkg);
                    setAssignTargetId('');
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Assign
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(pkg)}
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  title="Edit package"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(pkg)}
                  className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  title="Delete package"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Package Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {editing ? `Edit "${editing.name}"` : 'Create New Package'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Package Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Gold Plan"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Applies To *</label>
                  <select
                    disabled={Boolean(editing)}
                    value={form.target_type}
                    onChange={(e) => setForm({ ...form, target_type: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400 disabled:bg-slate-100"
                  >
                    <option value="restaurant">Restaurant</option>
                    <option value="deliveryman">Deliveryman</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Price *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Duration (days)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.duration_days}
                    onChange={(e) => setForm({ ...form, duration_days: e.target.value })}
                    placeholder="0 = Unlimited"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Commission (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.commission_rate}
                    onChange={(e) => setForm({ ...form, commission_rate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Max Orders</label>
                  <input
                    type="number"
                    min="0"
                    value={form.max_orders}
                    onChange={(e) => setForm({ ...form, max_orders: e.target.value })}
                    placeholder="Leave blank for unlimited"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                {form.target_type === 'restaurant' ? (
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Max Menu Items</label>
                    <input
                      type="number"
                      min="0"
                      value={form.max_menu_items}
                      onChange={(e) => setForm({ ...form, max_menu_items: e.target.value })}
                      placeholder="Leave blank for unlimited"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Digital Payout Days</label>
                    <input
                      type="number"
                      min="0"
                      value={form.digital_payout_days}
                      onChange={(e) => setForm({ ...form, digital_payout_days: e.target.value })}
                      placeholder="0 = Same day"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {form.target_type === 'restaurant' && (
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Digital Payout Days</label>
                    <input
                      type="number"
                      min="0"
                      value={form.digital_payout_days}
                      onChange={(e) => setForm({ ...form, digital_payout_days: e.target.value })}
                      placeholder="0 = Same day"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Sort Order</label>
                  <input
                    type="number"
                    min="0"
                    value={form.sort_order}
                    onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.web_portal_access)}
                    onChange={(e) => setForm({ ...form, web_portal_access: e.target.checked })}
                    className="h-4 w-4 accent-orange-500"
                  />
                  <span className="font-semibold text-slate-700">Web Portal Access</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.order_notifications)}
                    onChange={(e) => setForm({ ...form, order_notifications: e.target.checked })}
                    className="h-4 w-4 accent-orange-500"
                  />
                  <span className="font-semibold text-slate-700">Order Notifications</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.is_trial)}
                    onChange={(e) => setForm({ ...form, is_trial: e.target.checked })}
                    className="h-4 w-4 accent-orange-500"
                  />
                  <span className="font-semibold text-slate-700">Trial Plan (7 days)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.requires_cnic)}
                    onChange={(e) => setForm({ ...form, requires_cnic: e.target.checked })}
                    className="h-4 w-4 accent-rose-500"
                  />
                  <span className="font-semibold text-rose-700">Valid CNIC Required</span>
                </label>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short summary of what this package includes..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Features (one per line)
                </label>
                <textarea
                  rows={3}
                  value={form.features_text}
                  onChange={(e) => setForm({ ...form, features_text: e.target.value })}
                  placeholder={'Unlimited menu items\n0% commission on orders\nPriority support'}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                />
              </div>

              <label className="flex items-center gap-2 font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-orange-500 focus:ring-orange-400"
                />
                Package is active and selectable
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-orange-500 px-5 py-2 font-bold text-white hover:bg-orange-600 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Package Modal (Admin Only) */}
      {assignPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                Assign &ldquo;{assignPkg.name}&rdquo;
              </h2>
              <button
                type="button"
                onClick={() => setAssignPkg(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Select a {assignPkg.target_type === 'restaurant' ? 'restaurant' : 'deliveryman'} to assign this package.
            </p>
            <form onSubmit={handleAssign} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  {assignPkg.target_type === 'restaurant' ? 'Restaurant' : 'Deliveryman'}
                </label>
                <select
                  required
                  value={assignTargetId}
                  onChange={(e) => setAssignTargetId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-orange-400"
                >
                  <option value="">— Choose —</option>
                  {assignPkg.target_type === 'restaurant'
                    ? restaurants.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} (Current: {r.package?.name || r.subscription_plan || 'None'})
                        </option>
                      ))
                    : drivers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} (Current: {d.package?.name || 'None'})
                        </option>
                      ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignPkg(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning || !assignTargetId}
                  className="rounded-xl bg-orange-500 px-5 py-2 font-bold text-white hover:bg-orange-600 disabled:opacity-60"
                >
                  {assigning ? 'Assigning...' : 'Assign Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">Delete Package?</h3>
            <p className="mt-1.5 text-xs text-slate-600">
              Delete <strong>{confirmDelete.name}</strong>? Currently assigned{' '}
              {confirmDelete.target_type === 'restaurant' ? 'restaurants' : 'deliverymen'} will remain active with no package selected.
            </p>
            <div className="mt-5 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDelete)}
                className="rounded-xl bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
