import { useEffect, useState } from 'react';
import {
  MapPin,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  Power,
  Store,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';

const CITY_PRESETS = [
  { name: 'Hyderabad', region: 'Sindh', lat: 25.396, lng: 68.3578 },
  { name: 'Larkana', region: 'Sindh', lat: 27.559, lng: 68.212 },
  { name: 'Khairpur', region: 'Sindh', lat: 27.5295, lng: 68.7592 },
  { name: 'Karachi', region: 'Sindh', lat: 24.8607, lng: 67.0011 },
  { name: 'Lahore', region: 'Punjab', lat: 31.5204, lng: 74.3587 },
  { name: 'Islamabad', region: 'ICT', lat: 33.6844, lng: 73.0479 },
];

const EMPTY_FORM = {
  name: '',
  region: 'Sindh',
  country_code: 'PK',
  latitude: '',
  longitude: '',
  default_delivery_fee: '80',
  per_km_delivery_fee: '15',
  max_delivery_radius_km: '15',
  currency_code: 'PKR',
  is_active: true,
};

export default function AdminCitiesPage() {
  const { formatPrice } = useSettings();
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadCities = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/cities');
      setCities(res.data?.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load cities.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCities();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (city) => {
    setEditing(city);
    setForm({
      name: city.name || '',
      region: city.region || 'Sindh',
      country_code: city.country_code || 'PK',
      latitude: String(city.latitude ?? ''),
      longitude: String(city.longitude ?? ''),
      default_delivery_fee: String(city.default_delivery_fee ?? 80),
      per_km_delivery_fee: String(city.per_km_delivery_fee ?? 15),
      max_delivery_radius_km: String(city.max_delivery_radius_km ?? 15),
      currency_code: city.currency_code || 'PKR',
      is_active: Boolean(city.is_active),
    });
    setError('');
    setModalOpen(true);
  };

  const applyPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      name: preset.name,
      region: preset.region,
      latitude: String(preset.lat),
      longitude: String(preset.lng),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        default_delivery_fee: Number(form.default_delivery_fee || 0),
        per_km_delivery_fee: Number(form.per_km_delivery_fee || 0),
        max_delivery_radius_km: Number(form.max_delivery_radius_km || 15),
      };
      if (editing) {
        await api.put(`/admin/cities/${editing.id}`, payload);
        setNotice(`City "${form.name}" updated.`);
      } else {
        await api.post('/admin/cities', payload);
        setNotice(`City "${form.name}" added and is now live on the website and apps.`);
      }
      setModalOpen(false);
      loadCities();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not save city.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (city) => {
    setNotice('');
    setError('');
    try {
      await api.put(`/admin/cities/${city.id}`, { is_active: !city.is_active });
      setNotice(`"${city.name}" is now ${!city.is_active ? 'Active' : 'Inactive'}.`);
      loadCities();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (city) => {
    setNotice('');
    setError('');
    try {
      await api.delete(`/admin/cities/${city.id}`);
      setNotice(`City "${city.name}" deleted.`);
      loadCities();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Service Cities</h1>
          <p className="text-xs text-slate-500">
            Launch city is Sukkur. Add more cities anytime — active cities immediately appear on the website and mobile apps.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" />
          <span>Add New City</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
          <XCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading cities...
        </div>
      ) : cities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No cities configured yet. Add Sukkur or another city to begin.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cities.map((city) => (
            <div
              key={city.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-slate-900">{city.name}</h2>
                      <p className="text-[11px] text-slate-500">
                        {city.region || 'Sindh'}, {city.country_code || 'PK'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      city.is_active
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {city.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <p className="text-[10px] text-slate-400">Default Delivery</p>
                    <p className="font-bold text-slate-800">
                      {formatPrice(city.default_delivery_fee || 0)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <p className="text-[10px] text-slate-400">Max Radius</p>
                    <p className="font-bold text-slate-800">
                      {Number(city.max_delivery_radius_km || 15)} km
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Store className="h-3.5 w-3.5 text-slate-400" />
                  <span>{city.restaurants_count ?? 0} linked restaurants</span>
                </div>
              </div>

              <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => toggleActive(city)}
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>{city.is_active ? 'Pause' : 'Activate'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(city)}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-600 hover:bg-slate-50"
                  title="Edit city"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(city)}
                  className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-600 hover:bg-rose-100"
                  title="Delete city"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-slate-900">
                {editing ? `Edit City — ${editing.name}` : 'Add New City'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!editing && (
              <div className="mt-3">
                <p className="text-[11px] font-bold text-slate-500 mb-1.5">Quick Presets:</p>
                <div className="flex flex-wrap gap-1.5">
                  {CITY_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-700 hover:bg-orange-100"
                    >
                      + {p.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">City Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Hyderabad"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Region / Province</label>
                  <input
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value })}
                    placeholder="Sindh"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Latitude *</label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                    placeholder="25.3960"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Longitude *</label>
                  <input
                    required
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                    placeholder="68.3578"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Delivery Fee</label>
                  <input
                    type="number"
                    min="0"
                    value={form.default_delivery_fee}
                    onChange={(e) => setForm({ ...form, default_delivery_fee: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Per km Fee</label>
                  <input
                    type="number"
                    min="0"
                    value={form.per_km_delivery_fee}
                    onChange={(e) => setForm({ ...form, per_km_delivery_fee: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Max Radius (km)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.max_delivery_radius_km}
                    onChange={(e) => setForm({ ...form, max_delivery_radius_km: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-4 w-4 accent-orange-500"
                />
                <span className="font-bold text-slate-700">
                  Active immediately (visible in front-end city list)
                </span>
              </label>

              {error && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  {error}
                </p>
              )}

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
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add City'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
