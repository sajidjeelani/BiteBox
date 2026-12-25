import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import api from '../../services/api';

export default function DriverReviewsPage() {
  const [data, setData] = useState({ avg_rating: null, count: 0, reviews: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/driver/reviews')
      .then((res) => setData(res.data?.data || { avg_rating: null, count: 0, reviews: [] }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">My Reviews</h1>
          <p className="text-xs text-slate-500">Customer ratings from your completed deliveries.</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2">
          <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
          <span className="text-lg font-extrabold text-slate-900">{data.avg_rating ?? '—'}</span>
          <span className="text-xs font-semibold text-slate-500">({data.count} reviews)</span>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading reviews...
        </div>
      ) : data.reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm font-semibold text-slate-500">
          No customer reviews yet.
        </div>
      ) : (
        <div className="space-y-3">
          {data.reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-slate-900">{r.customer_name}</p>
                  {r.order_number && (
                    <p className="text-[11px] text-slate-400">Order {r.order_number}</p>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {r.rating}.0
                </span>
              </div>
              {r.comment && <p className="mt-2 text-xs text-slate-600">{r.comment}</p>}
              <p className="mt-2 text-[10px] text-slate-400">{r.created_at}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
