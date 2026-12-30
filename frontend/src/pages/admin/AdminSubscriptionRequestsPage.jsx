import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Clock, Store, Bike } from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';

const STATUS_BADGE = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function AdminSubscriptionRequestsPage() {
  const { formatPrice } = useSettings();
  const [requests, setRequests] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/subscription-requests', {
        params: {
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(typeFilter ? { target_type: typeFilter } : {}),
        },
      });
      setRequests(res.data?.data?.requests || []);
      setCounts(res.data?.data?.counts || { pending: 0, approved: 0, rejected: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter, typeFilter]);

  const review = async (reqId, status) => {
    setBusyId(reqId);
    setNotice('');
    try {
      await api.patch(`/admin/subscription-requests/${reqId}`, {
        status,
        admin_note: notes[reqId] || '',
      });
      setNotice(`Subscription request marked as ${status}.`);
      load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Subscription Requests</h1>
          <p className="text-xs text-slate-500">
            Review, approve, or reject Restaurant and Rider package requests. Approving activates the plan automatically.
          </p>
        </div>
        <div className="flex gap-2 text-xs font-bold">
          <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-amber-700">
            Pending: {counts.pending}
          </span>
          <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-emerald-700">
            Approved: {counts.approved}
          </span>
          <span className="rounded-xl bg-rose-50 px-3 py-1.5 text-rose-700">
            Rejected: {counts.rejected}
          </span>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2 text-xs">
        {['', 'pending', 'approved', 'rejected'].map((s) => (
          <button
            key={s || 'all'}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`rounded-xl px-3.5 py-2 font-bold ${
              statusFilter === s ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            {s ? s[0].toUpperCase() + s.slice(1) : 'All Statuses'}
          </button>
        ))}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-700"
        >
          <option value="">All Types</option>
          <option value="restaurant">Restaurants</option>
          <option value="deliveryman">Riders</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading subscription requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No subscription requests found.
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {r.target_type === 'restaurant' ? (
                      <Store className="h-4 w-4 text-orange-500" />
                    ) : (
                      <Bike className="h-4 w-4 text-blue-500" />
                    )}
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {r.applicant_name}
                      {r.business_name ? ` • ${r.business_name}` : ''}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        STATUS_BADGE[r.status] || STATUS_BADGE.pending
                      }`}
                    >
                      {r.status === 'pending' && <Clock className="h-3 w-3" />}
                      {r.status === 'approved' && <CheckCircle2 className="h-3 w-3" />}
                      {r.status === 'rejected' && <XCircle className="h-3 w-3" />}
                      {r.status}
                    </span>
                    {r.request_type && r.request_type !== 'subscribe' && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 border border-indigo-200">
                        {r.request_type}
                      </span>
                    )}
                    {!r.user_id && !r.restaurant_id && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 border border-amber-300">
                        Guest — Link Account Before Approve
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {r.applicant_email} • {r.applicant_phone} • {r.city || 'Sukkur'}
                    {r.applicant_cnic ? ` • CNIC: ${r.applicant_cnic}` : ''}
                  </p>
                  <p className="mt-1 text-xs font-bold text-orange-600">
                    Requested Plan: {r.package?.name || 'Package'} (
                    {Number(r.package?.price || 0) === 0 ? 'Free' : formatPrice(r.package?.price)})
                    {r.payment_status ? ` • Payment: ${r.payment_status.toUpperCase()}` : ''}
                    {r.payment_reference ? ` (${r.payment_reference})` : ''}
                  </p>
                  {r.notes && (
                    <p className="mt-1 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                      <strong>Applicant Note:</strong> {r.notes}
                    </p>
                  )}
                </div>

                <div className="w-full max-w-xs space-y-2">
                  <input
                    value={notes[r.id] ?? r.admin_note ?? ''}
                    onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                    placeholder="Optional admin note..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-orange-400"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyId === r.id || r.status === 'approved'}
                      onClick={() => review(r.id, 'approved')}
                      className="flex-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {r.status === 'approved' ? 'Already Approved' : 'Approve & Activate'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => review(r.id, 'rejected')}
                      className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
