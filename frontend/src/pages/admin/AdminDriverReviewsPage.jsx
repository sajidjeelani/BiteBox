import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import api from '../../services/api';

export default function AdminDriverReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/driver-reviews')
      .then((res) => setReviews(res.data?.data || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Deliveryman Reviews</h1>
        <p className="text-xs text-slate-500">Customer ratings and feedback for your delivery fleet.</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Comment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Loading reviews...</td></tr>
              )}
              {!loading && reviews.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No deliveryman reviews submitted yet.</td></tr>
              )}
              {!loading && reviews.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    <Link to={`/admin/drivers/${r.driver_id}`} className="hover:text-orange-600">
                      {r.driver?.name || `Driver #${r.driver_id}`}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{r.customer?.name || 'Customer'}</td>
                  <td className="px-4 py-3 font-semibold text-orange-600">{r.order?.order_number || '—'}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {r.rating}/5
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{r.comment || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
