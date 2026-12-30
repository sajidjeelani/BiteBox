import { useEffect, useState } from 'react';
import {
  Gift,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  RotateCcw,
  Settings,
  History,
  AlertCircle,
  Ban,
} from 'lucide-react';
import api from '../../services/api';

const STATUS_BADGE = {
  pending: 'bg-amber-50 text-amber-700',
  rewarded: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
  revoked: 'bg-red-50 text-red-700',
  suspicious: 'bg-purple-50 text-purple-700',
};

export default function AdminReferralsPage() {
  const [tab, setTab] = useState('referrals');
  const [stats, setStats] = useState({});
  const [referrals, setReferrals] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [settings, setSettings] = useState(null);
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/referrals', {
        params: {
          ...(filterType ? { type: filterType } : {}),
          ...(filterStatus ? { status: filterStatus } : {}),
        },
      });
      const d = res.data?.data || {};
      setStats(d.stats || {});
      setReferrals(d.referrals || []);
      setAuditLogs(d.audit_logs || []);
      setSettings(d.settings || null);
    } catch {
      showToast('Failed to load referral program data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterType, filterStatus]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      await api.put('/admin/referrals/settings', {
        is_enabled: Boolean(settings.is_enabled),
        customer_enabled: Boolean(settings.customer_enabled),
        restaurant_enabled: Boolean(settings.restaurant_enabled),
        rider_enabled: Boolean(settings.rider_enabled),
        customer_reward_percent: Number(settings.customer_reward_percent),
        restaurant_reward_days: Number(settings.restaurant_reward_days),
        rider_reward_days: Number(settings.rider_reward_days),
        max_rewards_per_month: Number(settings.max_rewards_per_month),
        terms_and_conditions: settings.terms_and_conditions || '',
      });
      showToast('Referral settings saved successfully.');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (referralId, action) => {
    try {
      await api.patch(`/admin/referrals/${referralId}/review`, { action });
      showToast(`Referral marked as ${action}.`);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed right-5 top-5 z-50 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          {toast.msg}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Referral Program Management</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure customer, restaurant, and rider referral rules, review suspicious activity, and audit every reward action.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Total Referrals</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.total || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Pending</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">{stats.pending || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Rewarded</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{stats.rewarded || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Suspicious</p>
          <p className="mt-1 text-2xl font-extrabold text-purple-600">{stats.suspicious || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Rejected / Revoked</p>
          <p className="mt-1 text-2xl font-extrabold text-red-600">{stats.rejected || 0}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1">
        <button
          onClick={() => setTab('referrals')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'referrals' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Gift className="h-4 w-4" /> Referrals ({referrals.length})
        </button>
        <button
          onClick={() => setTab('settings')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'settings' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Settings className="h-4 w-4" /> Rules &amp; Terms
        </button>
        <button
          onClick={() => setTab('audit')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === 'audit' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <History className="h-4 w-4" /> Audit Log ({auditLogs.length})
        </button>
      </div>

      {tab === 'referrals' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
            >
              <option value="">All Account Types</option>
              <option value="customer">Customer</option>
              <option value="restaurant">Restaurant</option>
              <option value="rider">Rider</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="rewarded">Rewarded</option>
              <option value="suspicious">Suspicious</option>
              <option value="rejected">Rejected</option>
              <option value="revoked">Revoked</option>
            </select>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">Loading referrals...</div>
            ) : referrals.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">No referral records match your filters.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Type / Code</th>
                      <th className="px-4 py-3">Referrer</th>
                      <th className="px-4 py-3">Referred</th>
                      <th className="px-4 py-3">Reward</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {referrals.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                            {r.referral_type}
                          </span>
                          <p className="mt-1 font-mono text-xs font-bold text-slate-900">{r.referral_code_used}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-bold text-slate-900">{r.referrer_restaurant?.name || r.referrer?.name || '—'}</p>
                          <p className="text-slate-400">{r.referrer?.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-bold text-slate-900">{r.referred_restaurant?.name || r.referred_user?.name || '—'}</p>
                          <p className="text-slate-400">{r.referred_user?.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold">
                          {r.reward_type === 'discount_percent'
                            ? `${Number(r.reward_value)}% Off`
                            : `+${Number(r.reward_value)} Days`}
                          <p className="text-[11px] font-normal text-slate-400 capitalize">{r.reward_status}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${STATUS_BADGE[r.status] || 'bg-slate-100 text-slate-600'}`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1">
                            <button onClick={() => handleReview(r.id, 'approve')} title="Approve Reward" className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50">
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleReview(r.id, 'suspicious')} title="Flag Suspicious" className="rounded-lg p-1.5 text-purple-600 hover:bg-purple-50">
                              <ShieldAlert className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleReview(r.id, 'reject')} title="Reject" className="rounded-lg p-1.5 text-red-600 hover:bg-red-50">
                              <XCircle className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleReview(r.id, 'revoke')} title="Revoke Reward" className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100">
                              <RotateCcw className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleReview(r.id, 'suspend_referrer')} title="Suspend Referrer & Terminate Subscription" className="rounded-lg p-1.5 text-red-700 hover:bg-red-100">
                              <Ban className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'settings' && settings && (
        <form onSubmit={handleSaveSettings} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { key: 'is_enabled', label: 'Master Referral Program' },
              { key: 'customer_enabled', label: 'Customer Referrals' },
              { key: 'restaurant_enabled', label: 'Restaurant Referrals' },
              { key: 'rider_enabled', label: 'Rider Referrals' },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm font-bold text-slate-800">
                {item.label}
                <input
                  type="checkbox"
                  checked={Boolean(settings[item.key])}
                  onChange={(e) => setSettings({ ...settings, [item.key]: e.target.checked })}
                  className="h-4 w-4 rounded text-orange-500"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="text-xs font-bold text-slate-600">Customer Reward (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={settings.customer_reward_percent}
                onChange={(e) => setSettings({ ...settings, customer_reward_percent: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Restaurant Free Days</label>
              <input
                type="number"
                min="1"
                max="365"
                value={settings.restaurant_reward_days}
                onChange={(e) => setSettings({ ...settings, restaurant_reward_days: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Rider Free Days</label>
              <input
                type="number"
                min="1"
                max="365"
                value={settings.rider_reward_days}
                onChange={(e) => setSettings({ ...settings, rider_reward_days: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Max Rewards / Month</label>
              <input
                type="number"
                min="1"
                max="100"
                value={settings.max_rewards_per_month}
                onChange={(e) => setSettings({ ...settings, max_rewards_per_month: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-600">Terms &amp; Conditions (Fraud &amp; Suspension Policy)</label>
            <textarea
              rows={5}
              value={settings.terms_and_conditions || ''}
              onChange={(e) => setSettings({ ...settings, terms_and_conditions: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Referral Rules'}
          </button>
        </form>
      )}

      {tab === 'audit' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">No audit entries yet.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">IP</th>
                  <th className="px-4 py-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">{log.action}</td>
                    <td className="px-4 py-3 text-slate-600">{log.actor?.name || 'System'}</td>
                    <td className="px-4 py-3 font-mono text-slate-400">{log.ip_address || '—'}</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(log.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
