import { useEffect, useState } from 'react';
import {
  Plus,
  Megaphone,
  CheckCircle2,
  Clock,
  XCircle,
  Trash2,
  Edit3,
  Upload,
  Pause,
  Play,
  X,
} from 'lucide-react';
import api from '../../services/api';

const EMPTY_AD = {
  id: null,
  title: '',
  subtitle: '',
  badge_text: 'SPECIAL OFFER',
  cta_text: 'Order Now',
  image_url: '',
  starts_at: '',
  ends_at: '',
};

const APPROVAL_BADGE = {
  approved: { label: 'Approved & Live', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  pending: { label: 'Pending Super Admin Approval', cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
  rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200', icon: XCircle },
};

export default function VendorAdsPage() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_AD);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');

  const loadAds = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/ads');
      setAds(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAds();
  }, []);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'ads');
      const res = await api.post('/vendor/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, image_url: res.data?.data?.url || '' }));
    } catch {
      flash('Banner upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (form.id) {
        const res = await api.put(`/vendor/ads/${form.id}`, form);
        setAds((prev) => prev.map((a) => (a.id === form.id ? res.data?.data : a)));
        flash('Advertisement updated and resubmitted for Super Admin approval.');
      } else {
        const res = await api.post('/vendor/ads', form);
        setAds((prev) => [res.data?.data, ...prev]);
        flash('Advertisement submitted for Super Admin approval.');
      }
      setModalOpen(false);
    } catch (err) {
      flash(err.response?.data?.message || 'Could not save advertisement.');
    }
  };

  const handleToggle = async (ad) => {
    const res = await api.patch(`/vendor/ads/${ad.id}/toggle`);
    setAds((prev) => prev.map((a) => (a.id === ad.id ? res.data?.data : a)));
    flash(res.data?.message || 'Ad status updated.');
  };

  const handleDelete = async (ad) => {
    await api.delete(`/vendor/ads/${ad.id}`);
    setAds((prev) => prev.filter((a) => a.id !== ad.id));
    flash('Advertisement deleted.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Advertisements & Promotions</h1>
          <p className="text-xs text-slate-500">
            Create promo banners for your restaurant page. Ads go live after Super Admin approval.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_AD);
            setModalOpen(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" />
          <span>Create Advertisement</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading advertisements...
        </div>
      ) : ads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Megaphone className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-700">No advertisements yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Launch a combo offer or seasonal banner for your restaurant storefront.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ads.map((ad) => {
            const meta = APPROVAL_BADGE[ad.status] || APPROVAL_BADGE.pending;
            const StatusIcon = meta.icon;
            return (
              <div key={ad.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="relative bg-gradient-to-r from-slate-900 to-orange-700 p-5 text-white">
                  {ad.image_url && (
                    <img
                      src={ad.image_url}
                      alt={ad.title}
                      className="absolute inset-0 h-full w-full object-cover opacity-30"
                    />
                  )}
                  <div className="relative">
                    {ad.badge_text && (
                      <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                        {ad.badge_text}
                      </span>
                    )}
                    <h3 className="mt-2 text-base font-extrabold">{ad.title}</h3>
                    {ad.subtitle && <p className="mt-1 text-xs text-white/85">{ad.subtitle}</p>}
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.cls}`}>
                      <StatusIcon className="h-3 w-3" />
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {ad.starts_at || 'Now'} → {ad.ends_at || 'Ongoing'}
                    </span>
                  </div>

                  {ad.admin_note && (
                    <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                      <strong>Admin Note:</strong> {ad.admin_note}
                    </p>
                  )}

                  <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ ...ad, starts_at: ad.starts_at || '', ends_at: ad.ends_at || '' });
                        setModalOpen(true);
                      }}
                      className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggle(ad)}
                      className="flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-100"
                    >
                      {ad.is_active ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      {ad.is_active ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(ad)}
                      className="ml-auto rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">
                {form.id ? 'Edit Advertisement' : 'New Advertisement'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-700">Headline *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Weekend Family Platter — Free Drinks"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Subtitle</label>
                <textarea
                  rows={2}
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Badge Text</label>
                  <input
                    value={form.badge_text}
                    onChange={(e) => setForm({ ...form, badge_text: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Button Label</label>
                  <input
                    value={form.cta_text}
                    onChange={(e) => setForm({ ...form, cta_text: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Start Date</label>
                  <input
                    type="date"
                    value={form.starts_at}
                    onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">End Date</label>
                  <input
                    type="date"
                    value={form.ends_at}
                    onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-700">Banner Image</label>
                <div className="flex items-center gap-2">
                  <input
                    value={form.image_url}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                    placeholder="Image URL or upload..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 outline-none"
                  />
                  <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-700">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600"
              >
                Submit for Approval
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
