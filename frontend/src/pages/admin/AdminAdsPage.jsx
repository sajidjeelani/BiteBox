import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';
import api from '../../services/api';

export default function AdminAdsPage() {
  const [ads, setAds] = useState([]);
  const [notes, setNotes] = useState({});
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await api.get('/admin/ads');
    setAds(res.data?.data || []);
  };

  useEffect(() => {
    load();
  }, []);

  const review = async (ad, status) => {
    await api.patch(`/admin/ads/${ad.id}/review`, {
      status,
      admin_note: notes[ad.id] || '',
    });
    setNotice(`Ad "${ad.title}" marked as ${status}.`);
    setTimeout(() => setNotice(''), 3000);
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Restaurant Advertisements</h1>
        <p className="text-xs text-slate-500">Approve or reject promotional banners submitted by restaurants.</p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">{notice}</div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {ads.map((ad) => (
          <div key={ad.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs text-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase text-orange-600">{ad.restaurant_name}</p>
                <h3 className="mt-0.5 text-sm font-extrabold text-slate-900">{ad.title}</h3>
                {ad.subtitle && <p className="mt-1 text-slate-500">{ad.subtitle}</p>}
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${
                  ad.status === 'approved'
                    ? 'bg-emerald-50 text-emerald-700'
                    : ad.status === 'rejected'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {ad.status === 'approved' ? <CheckCircle2 className="h-3 w-3" /> : ad.status === 'rejected' ? <XCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                {ad.status}
              </span>
            </div>

            <input
              value={notes[ad.id] ?? ad.admin_note ?? ''}
              onChange={(e) => setNotes((prev) => ({ ...prev, [ad.id]: e.target.value }))}
              placeholder="Optional admin note / rejection reason..."
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
            />

            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => review(ad, 'approved')} className="rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white hover:bg-emerald-700">
                Approve & Publish
              </button>
              <button type="button" onClick={() => review(ad, 'rejected')} className="rounded-xl bg-rose-600 px-3.5 py-2 font-bold text-white hover:bg-rose-700">
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
