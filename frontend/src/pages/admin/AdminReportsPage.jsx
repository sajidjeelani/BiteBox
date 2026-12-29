import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Flag, Search, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';

const STATUS_BADGE = {
  open: 'bg-amber-100 text-amber-800',
  in_review: 'bg-blue-100 text-blue-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  dismissed: 'bg-slate-200 text-slate-700',
};

const ROLE_BADGE = {
  customer: 'bg-indigo-50 text-indigo-700',
  vendor: 'bg-orange-50 text-orange-700',
  rider: 'bg-sky-50 text-sky-700',
};

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(null);
  const [editForm, setEditForm] = useState({ status: 'in_review', admin_action: '', admin_feedback: '' });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/reports', {
        params: { status: statusFilter, role: roleFilter, q: search.trim() || undefined },
      });
      setReports(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, roleFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const openReport = (r) => {
    setActive(r);
    setEditForm({
      status: r.status || 'open',
      admin_action: r.admin_action || '',
      admin_feedback: r.admin_feedback || '',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!active) return;
    setSaving(true);
    setNotice('');
    try {
      await api.patch(`/admin/reports/${active.id}`, editForm);
      setNotice(`Report ${active.report_number} updated.`);
      setActive(null);
      load();
    } catch (err) {
      setNotice(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
            <Flag className="h-5 w-5 text-orange-500" />
            <span>Reports & Complaints</span>
          </h1>
          <p className="text-xs text-slate-500">
            Review reports from customers, restaurants, and riders. Feedback is sent back to their portal/app.
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search report #, subject..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_review">In Review</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">All Roles</option>
          <option value="customer">Customer</option>
          <option value="vendor">Restaurant</option>
          <option value="rider">Rider</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Report #</th>
              <th className="px-4 py-3">Reporter</th>
              <th className="px-4 py-3">Category / Subject</th>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  Loading reports...
                </td>
              </tr>
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  No reports found.
                </td>
              </tr>
            ) : (
              reports.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-extrabold text-slate-900">{r.report_number}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{r.user?.name || 'User'}</p>
                    <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${ROLE_BADGE[r.user_role] || 'bg-slate-100 text-slate-600'}`}>
                      {r.user_role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{r.subject}</p>
                    <p className="text-[11px] text-slate-500">{r.category_label}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-orange-600">
                    {r.order_number || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE[r.status] || 'bg-slate-100 text-slate-700'}`}>
                      {r.status_label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openReport(r)}
                      className="rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-orange-500"
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Review Modal */}
      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {active.report_number} — {active.subject}
                </h3>
                <p className="text-xs text-slate-500">
                  {active.user?.name} ({active.user_role}) {active.order_number ? `• ${active.order_number}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActive(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
              <p className="mb-1 text-[10px] font-bold uppercase text-slate-400">{active.category_label}</p>
              <p>{active.description}</p>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                >
                  <option value="open">Open</option>
                  <option value="in_review">In Review</option>
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Action Taken</label>
                <input
                  type="text"
                  value={editForm.admin_action}
                  onChange={(e) => setEditForm((p) => ({ ...p, admin_action: e.target.value }))}
                  placeholder="e.g. Refunded delivery fee, Warned rider, Blocked account"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Feedback to Reporter (visible in their portal/app)
                </label>
                <textarea
                  rows={3}
                  value={editForm.admin_feedback}
                  onChange={(e) => setEditForm((p) => ({ ...p, admin_feedback: e.target.value }))}
                  placeholder="Write your response or resolution details..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActive(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Update & Notify'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
