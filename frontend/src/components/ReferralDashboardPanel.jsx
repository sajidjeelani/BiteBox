import { useEffect, useState } from 'react';
import { Gift, Copy, Check, Share2, Users, Clock, CheckCircle2, XCircle, ShieldAlert } from 'lucide-react';
import api from '../services/api';

const STATUS_BADGE = {
  pending: 'bg-amber-50 text-amber-700',
  rewarded: 'bg-emerald-50 text-emerald-700',
  qualified: 'bg-blue-50 text-blue-700',
  rejected: 'bg-red-50 text-red-700',
  revoked: 'bg-red-50 text-red-700',
  suspicious: 'bg-purple-50 text-purple-700',
};

export default function ReferralDashboardPanel({ type = 'customer', title = 'Referral Program' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get('/referrals/dashboard', { params: { type } })
      .then((res) => setData(res.data?.data || null))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [type]);

  const copyText = (key, text) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(''), 2000);
    });
  };

  const shareWhatsApp = () => {
    if (!data?.referral_url) return;
    const msg = encodeURIComponent(
      `Join BiteBox using my referral code ${data.referral_code}: ${data.referral_url}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
  };

  const shareNative = async () => {
    if (!data?.referral_url) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join BiteBox',
          text: `Use my referral code ${data.referral_code} on BiteBox!`,
          url: data.referral_url,
        });
        return;
      } catch {
        // fallback copy
      }
    }
    copyText('url', data.referral_url);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading referral dashboard...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Unable to load referral information right now.
      </div>
    );
  }

  const s = data.stats || {};

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-orange-600 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              <Gift className="h-3.5 w-3.5" /> {title}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold">
              Earn {data.reward_rule?.label}
            </h2>
            <p className="mt-1 text-sm text-white/80">
              Share your unique code with other {type}s. Rewards are issued automatically after their first delivered order (max {s.monthly_limit || 5}/month).
            </p>
          </div>
          {!data.enabled && (
            <span className="rounded-full bg-red-500/90 px-3 py-1 text-xs font-bold">
              Currently Paused
            </span>
          )}
        </div>

        {/* Code + URL Share */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/10 px-4 py-3 backdrop-blur">
            <div>
              <p className="text-[10px] font-bold uppercase text-white/60">Your Referral Code</p>
              <p className="font-mono text-lg font-extrabold tracking-wider">{data.referral_code}</p>
            </div>
            <button
              type="button"
              onClick={() => copyText('code', data.referral_code)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-900 hover:bg-orange-50"
            >
              {copied === 'code' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied === 'code' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/10 px-4 py-3 backdrop-blur">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase text-white/60">Shareable Link</p>
              <p className="truncate text-xs font-semibold">{data.referral_url}</p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                onClick={shareWhatsApp}
                className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600"
              >
                WhatsApp
              </button>
              <button
                type="button"
                onClick={shareNative}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-900 hover:bg-orange-50"
              >
                <Share2 className="h-3.5 w-3.5" /> Share
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Users className="h-4 w-4 text-slate-400" /> Total Referrals
          </div>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{s.total || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Clock className="h-4 w-4 text-amber-500" /> Pending
          </div>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">{s.pending || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Successful
          </div>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{s.successful || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <XCircle className="h-4 w-4 text-red-400" /> Rejected
          </div>
          <p className="mt-1 text-2xl font-extrabold text-red-600">{s.rejected || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Gift className="h-4 w-4 text-orange-500" />
            {type === 'customer' ? 'Available / Used' : 'Free Days Earned'}
          </div>
          <p className="mt-1 text-2xl font-extrabold text-orange-600">
            {type === 'customer'
              ? `${s.available_rewards || 0} / ${s.used_rewards || 0}`
              : `+${s.extra_subscription_days || 0}d`}
          </p>
          <p className="text-[11px] text-slate-400">
            This month: {s.monthly_rewards_earned || 0}/{s.monthly_limit || 5}
          </p>
        </div>
      </div>

      {/* Referral History Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-extrabold text-slate-900">Referral History</h3>
        </div>
        {(data.referrals || []).length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No referrals yet. Share your code above to start earning!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Referred</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reward</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.referrals.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{r.referred_name}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${STATUS_BADGE[r.status] || 'bg-slate-100 text-slate-600'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {r.reward_type === 'discount_percent'
                        ? `${Number(r.reward_value)}% Off (${r.reward_status})`
                        : `+${Number(r.reward_value)} Days (${r.reward_status})`}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {r.qualifying_order_number || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Terms */}
      {data.terms_and_conditions && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <div className="mb-1 flex items-center gap-1.5 font-extrabold">
            <ShieldAlert className="h-4 w-4 text-amber-600" /> Referral Program Terms & Fraud Policy
          </div>
          <p className="leading-relaxed">{data.terms_and_conditions}</p>
        </div>
      )}
    </div>
  );
}
