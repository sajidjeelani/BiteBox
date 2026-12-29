import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Flag, Send } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';

const STATUS_STYLE = {
  open: 'bg-amber-100 text-amber-800',
  in_review: 'bg-blue-100 text-blue-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  dismissed: 'bg-slate-200 text-slate-700',
};

const DEFAULT_CATEGORIES = [
  { value: 'order_issue', label: 'Order Issue' },
  { value: 'late_delivery', label: 'Late Delivery' },
  { value: 'wrong_item', label: 'Wrong / Missing Item' },
  { value: 'payment_issue', label: 'Payment Issue' },
  { value: 'restaurant_issue', label: 'Restaurant Behavior / Quality' },
  { value: 'rider_issue', label: 'Rider Behavior / Issue' },
  { value: 'customer_issue', label: 'Customer Issue' },
  { value: 'app_bug', label: 'App / Website Problem' },
  { value: 'other', label: 'Other' },
];

export default function ReportsPortalView({ title = 'Reports & Support' }) {
  const [searchParams] = useSearchParams();
  const [reports, setReports] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [form, setForm] = useState(() => ({
    category: searchParams.get('category') || 'order_issue',
    order_number: searchParams.get('order') || '',
    subject: searchParams.get('subject') || '',
    description: '',
  }));

  const load = useCallback(async () => {
    try {
      const [repRes, catRes] = await Promise.all([
        api.get('/reports'),
        api.get('/reports/categories').catch(() => null),
      ]);
      setReports(repRes.data?.data || []);
      if (catRes?.data?.data?.length) {
        setCategories(catRes.data.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) {
      setNotice({ type: 'error', text: 'Please enter a subject and description.' });
      return;
    }
    setSubmitting(true);
    setNotice({ type: '', text: '' });
    try {
      await api.post('/reports', form);
      setForm({ category: 'order_issue', order_number: '', subject: '', description: '' });
      setNotice({ type: 'success', text: 'Your report has been submitted. Admin will review it shortly.' });
      load();
    } catch (err) {
      setNotice({ type: 'error', text: getApiErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Flag className="h-5 w-5 text-orange-500" />
          <span>{title}</span>
        </h2>
        <p className="text-xs text-slate-500">
          Submit a report for anything that happened. You can track admin status and feedback right here.
        </p>
      </div>

      {notice.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            notice.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {notice.type === 'error' ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Submit Report Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <h3 className="text-sm font-extrabold text-slate-900">Submit a New Report</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
            >
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Order Number (Optional)
            </label>
            <input
              type="text"
              value={form.order_number}
              onChange={(e) => setForm((p) => ({ ...p, order_number: e.target.value }))}
              placeholder="e.g. BB-10038"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Subject</label>
          <input
            type="text"
            required
            value={form.subject}
            onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
            placeholder="Short summary of what happened"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Details</label>
          <textarea
            required
            rows={3}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Describe the issue clearly so admin can take action..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{submitting ? 'Submitting...' : 'Submit Report'}</span>
        </button>
      </form>

      {/* Submitted Reports History */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900">Your Submitted Reports ({reports.length})</h3>
        {loading ? (
          <p className="text-xs text-slate-400">Loading reports...</p>
        ) : reports.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            You haven&apos;t submitted any reports yet.
          </div>
        ) : (
          reports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-900">{r.report_number}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {r.category_label}
                  </span>
                  {r.order_number && (
                    <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-700">
                      {r.order_number}
                    </span>
                  )}
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_STYLE[r.status] || 'bg-slate-100 text-slate-700'}`}>
                  {r.status_label}
                </span>
              </div>

              <h4 className="mt-2 text-sm font-bold text-slate-900">{r.subject}</h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{r.description}</p>

              {(r.admin_feedback || r.admin_action) && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
                  <p className="font-extrabold text-emerald-800">Admin Feedback / Action</p>
                  {r.admin_action && (
                    <p className="mt-1 font-semibold text-emerald-900">Action: {r.admin_action}</p>
                  )}
                  {r.admin_feedback && (
                    <p className="mt-1 text-emerald-800">{r.admin_feedback}</p>
                  )}
                </div>
              )}

              <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                <Clock className="h-3 w-3" />
                <span>{r.created_at ? new Date(r.created_at).toLocaleString() : ''}</span>
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
