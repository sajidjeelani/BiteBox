import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Save, Upload, CheckCircle2, Clock, Truck, Store } from 'lucide-react';
import api from '../../services/api';
import EmailPreferencesCard from '../../components/EmailPreferencesCard';

const DAYS = [
  ['monday', 'Monday'],
  ['tuesday', 'Tuesday'],
  ['wednesday', 'Wednesday'],
  ['thursday', 'Thursday'],
  ['friday', 'Friday'],
  ['saturday', 'Saturday'],
  ['sunday', 'Sunday'],
];

const DEFAULT_HOURS = Object.fromEntries(
  DAYS.map(([key]) => [key, { open: '12:00', close: '23:30', closed: false }])
);

export default function VendorSettingsPage() {
  const { restaurant, setRestaurant } = useOutletContext();
  const [form, setForm] = useState({
    name: '',
    description: '',
    cuisine_type: '',
    phone: '',
    email: '',
    whatsapp: '',
    website: '',
    food_authority_license_no: '',
    logo_url: '',
    banner_url: '',
    min_order_amount: 0,
    delivery_fee: 80,
    delivery_mode: 'bitebox_delivery',
    own_delivery_fee: '',
    estimated_delivery_minutes: 30,
    avg_prep_minutes: 25,
    address: '',
    area: '',
    delivery_radius_km: 8,
  });
  const [hours, setHours] = useState(DEFAULT_HOURS);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!restaurant) return;
    setForm({
      name: restaurant.name || '',
      description: restaurant.description || '',
      cuisine_type: restaurant.cuisine_type || '',
      phone: restaurant.phone || '',
      email: restaurant.email || '',
      whatsapp: restaurant.whatsapp || '',
      website: restaurant.website || '',
      food_authority_license_no: restaurant.food_authority_license_no || '',
      logo_url: restaurant.logo_url || '',
      banner_url: restaurant.banner_url || '',
      min_order_amount: restaurant.min_order_amount ?? 0,
      delivery_fee: restaurant.delivery_fee ?? 80,
      delivery_mode: restaurant.delivery_mode || 'bitebox_delivery',
      own_delivery_fee: restaurant.own_delivery_fee ?? '',
      estimated_delivery_minutes: restaurant.estimated_delivery_minutes ?? 30,
      avg_prep_minutes: restaurant.avg_prep_minutes ?? 25,
      address: restaurant.primary_branch?.address || '',
      area: restaurant.primary_branch?.area || '',
      delivery_radius_km: restaurant.primary_branch?.delivery_radius_km ?? 8,
    });
    if (restaurant.working_hours && Object.keys(restaurant.working_hours).length > 0) {
      setHours({ ...DEFAULT_HOURS, ...restaurant.working_hours });
    }
  }, [restaurant]);

  const handleUpload = async (field, folder, file) => {
    if (!file) return;
    setUploading(field);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', folder);
      const res = await api.post('/vendor/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, [field]: res.data?.data?.url || '' }));
    } finally {
      setUploading('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const [profileRes, hoursRes] = await Promise.all([
        api.put('/vendor/restaurant', {
          ...form,
          own_delivery_fee: form.own_delivery_fee === '' ? null : Number(form.own_delivery_fee),
        }),
        api.put('/vendor/restaurant/hours', { working_hours: hours }),
      ]);
      setRestaurant({
        ...profileRes.data?.data,
        working_hours: hoursRes.data?.data?.working_hours || hours,
      });
      setNotice('Restaurant profile, delivery mode, and working hours saved.');
      setTimeout(() => setNotice(''), 3500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Restaurant Profile & Settings</h1>
          <p className="text-xs text-slate-500">
            Update logo, banner, contact info, delivery mode, and working hours.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : 'Save All Settings'}</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Branding (Logo & Banner) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Store className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-extrabold text-slate-900">Branding & Details</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 text-xs">
          <div>
            <label className="mb-1 block font-bold text-slate-700">Restaurant Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Cuisine Type</label>
            <input
              value={form.cuisine_type}
              onChange={(e) => setForm({ ...form, cuisine_type: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-bold text-slate-700">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">Logo Image</label>
            <div className="flex items-center gap-2">
              {form.logo_url && (
                <img src={form.logo_url} alt="Logo" className="h-10 w-10 rounded-lg object-cover border border-slate-200" />
              )}
              <input
                value={form.logo_url}
                onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                placeholder="Logo URL or upload..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 outline-none"
              />
              <label className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-700 flex items-center gap-1">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploading === 'logo_url' ? '...' : 'Upload'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload('logo_url', 'logos', e.target.files?.[0])} />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-bold text-slate-700">Cover Banner</label>
            <div className="flex items-center gap-2">
              <input
                value={form.banner_url}
                onChange={(e) => setForm({ ...form, banner_url: e.target.value })}
                placeholder="Banner URL or upload..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 outline-none"
              />
              <label className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-700 flex items-center gap-1">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploading === 'banner_url' ? '...' : 'Upload'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload('banner_url', 'banners', e.target.files?.[0])} />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Contact & Location */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-4 text-sm font-extrabold text-slate-900">Contact & Address Details</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          <div>
            <label className="mb-1 block font-bold text-slate-700">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">WhatsApp</label>
            <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Website</label>
            <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Food Authority License No.</label>
            <input value={form.food_authority_license_no} onChange={(e) => setForm({ ...form, food_authority_license_no: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Area</label>
            <input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-1 block font-bold text-slate-700">Full Street Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
        </div>
      </div>

      {/* Delivery Mode (Own Delivery vs BiteBox Delivery) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Truck className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-extrabold text-slate-900">Delivery Option & Prep Time</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          {[
            { value: 'bitebox_delivery', title: 'BiteBox Delivery', desc: 'Use BiteBox rider fleet' },
            { value: 'own_delivery', title: 'Own Delivery', desc: 'Use your own riders' },
            { value: 'both', title: 'Both Options', desc: 'Allow BiteBox or own riders' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setForm({ ...form, delivery_mode: opt.value })}
              className={`rounded-xl border p-3.5 text-left transition ${
                form.delivery_mode === opt.value
                  ? 'border-orange-500 bg-orange-50'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <p className="font-extrabold text-slate-900">{opt.title}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</p>
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-4 text-xs">
          <div>
            <label className="mb-1 block font-bold text-slate-700">Own Delivery Fee (Rs.)</label>
            <input type="number" min="0" value={form.own_delivery_fee} onChange={(e) => setForm({ ...form, own_delivery_fee: e.target.value })} placeholder="e.g. 60" className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Min Order (Rs.)</label>
            <input type="number" min="0" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Avg Prep Time (min)</label>
            <input type="number" min="5" max="180" value={form.avg_prep_minutes} onChange={(e) => setForm({ ...form, avg_prep_minutes: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Delivery Radius (km)</label>
            <input type="number" min="1" max="50" value={form.delivery_radius_km} onChange={(e) => setForm({ ...form, delivery_radius_km: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none" />
          </div>
        </div>
      </div>

      {/* Working Hours */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-extrabold text-slate-900">Working Hours</h2>
        </div>

        <div className="space-y-2.5 text-xs">
          {DAYS.map(([key, label]) => {
            const row = hours[key] || { open: '12:00', close: '23:30', closed: false };
            return (
              <div key={key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
                <span className="w-24 font-bold text-slate-800">{label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    disabled={row.closed}
                    value={row.open}
                    onChange={(e) =>
                      setHours((prev) => ({
                        ...prev,
                        [key]: { ...row, open: e.target.value },
                      }))
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 disabled:opacity-40"
                  />
                  <span className="text-slate-400">to</span>
                  <input
                    type="time"
                    disabled={row.closed}
                    value={row.close}
                    onChange={(e) =>
                      setHours((prev) => ({
                        ...prev,
                        [key]: { ...row, close: e.target.value },
                      }))
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 disabled:opacity-40"
                  />
                </div>
                <label className="flex items-center gap-1.5 font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    checked={Boolean(row.closed)}
                    onChange={(e) =>
                      setHours((prev) => ({
                        ...prev,
                        [key]: { ...row, closed: e.target.checked },
                      }))
                    }
                    className="accent-rose-500"
                  />
                  Closed
                </label>
              </div>
            );
          })}
        </div>
      </div>

      <EmailPreferencesCard />
    </form>
  );
}
