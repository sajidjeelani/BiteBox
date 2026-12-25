import { useEffect, useState } from 'react';
import {
  FileEdit,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

const TABS = [
  { key: 'pending', labelKey: 'pending' },
  { key: 'approved', labelKey: 'approved' },
  { key: 'rejected', labelKey: 'rejected' },
  { key: 'all', labelKey: 'all' },
];

export default function AdminDriverChangeRequestsPage() {
  const { t } = useLanguage();
  const [status, setStatus] = useState('pending');
  const [requests, setRequests] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const [reviewing, setReviewing] = useState(null); // { req, action: 'approve' | 'reject' }
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async (targetStatus = status) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/driver-change-requests', {
        params: { status: targetStatus },
      });
      const payload = res.data?.data || {};
      setRequests(payload.requests || []);
      if (payload.counts) setCounts(payload.counts);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.response?.data?.message || 'Could not load driver change requests.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(status);
  }, [status]);

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    if (!reviewing) return;
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await api.patch(`/admin/driver-change-requests/${reviewing.req.id}/review`, {
        action: reviewing.action,
        admin_note: adminNote.trim() || null,
      });
      setNotice({
        type: 'success',
        text:
          res.data?.message ||
          `Request ${reviewing.action === 'approve' ? 'approved' : 'rejected'}.`,
      });
      setReviewing(null);
      setAdminNote('');
      load(status);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.response?.data?.message || 'Failed to review request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <FileEdit className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">{t('driver_change_requests')}</h1>
            <p className="text-xs text-slate-500">
              Review edit requests submitted by approved drivers. Approved text-field edits apply automatically.
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {TABS.map((tabItem) => {
            const count = tabItem.key === 'all' ? null : counts[tabItem.key] ?? 0;
            return (
              <button
                key={tabItem.key}
                type="button"
                onClick={() => setStatus(tabItem.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  status === tabItem.key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{t(tabItem.labelKey)}</span>
                {count !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      status === tabItem.key
                        ? 'bg-white/20 text-white'
                        : tabItem.key === 'pending' && count > 0
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span className="flex-1">{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="opacity-70 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading change requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Clock className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-700">No {status} change requests</p>
          <p className="mt-1 text-xs text-slate-500">
            When an approved driver requests an edit to a locked field or document, it will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-extrabold text-slate-900">
                      {r.driver?.name || 'Deleted Driver'}
                    </h2>
                    <span className="text-xs text-slate-400">•</span>
                    <span className="text-xs font-semibold text-slate-600">
                      {r.driver?.email || '—'}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        r.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : r.status === 'rejected'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Submitted: {r.created_at ? new Date(r.created_at).toLocaleString() : '—'}
                    {r.reviewer?.name ? ` • Reviewed by ${r.reviewer.name}` : ''}
                  </p>
                </div>

                {r.status === 'pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewing({ req: r, action: 'approve' });
                        setAdminNote('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewing({ req: r, action: 'reject' });
                        setAdminNote('');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3.5 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Field</p>
                  <p className="mt-0.5 font-extrabold capitalize text-slate-900">
                    {String(r.field_name || '').replace(/_/g, ' ')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Current Value</p>
                  <p className="mt-0.5 font-semibold text-slate-600">{r.current_value || '—'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400">Requested Value</p>
                  <p className="mt-0.5 font-extrabold text-indigo-700">{r.requested_value}</p>
                </div>
              </div>

              {r.reason && (
                <p className="mt-3 text-xs text-slate-600">
                  <strong className="text-slate-800">Driver Reason:</strong> {r.reason}
                </p>
              )}
              {r.admin_note && (
                <p className="mt-1.5 text-xs text-slate-600">
                  <strong className="text-slate-800">Admin Note:</strong> {r.admin_note}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Review Modal (replaces browser confirm/prompt) */}
      {reviewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setReviewing(null)}
        >
          <form
            onSubmit={handleConfirmReview}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                {reviewing.action === 'approve' ? 'Approve Change Request' : 'Reject Change Request'}
              </h3>
              <button
                type="button"
                onClick={() => setReviewing(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-xs text-slate-700">
              <p>
                <strong>Driver:</strong> {reviewing.req.driver?.name}
              </p>
              <p className="capitalize">
                <strong>Field:</strong> {String(reviewing.req.field_name || '').replace(/_/g, ' ')}
              </p>
              <p>
                <strong>New Value:</strong> {reviewing.req.requested_value}
              </p>
              <div className="pt-2">
                <label className="mb-1 block font-bold text-slate-700">Admin Note (Optional)</label>
                <textarea
                  rows={3}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Optional note shown to the driver..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewing(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60 ${
                  reviewing.action === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submitting
                  ? t('saving')
                  : reviewing.action === 'approve'
                  ? t('confirm_approve')
                  : t('confirm_reject')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
