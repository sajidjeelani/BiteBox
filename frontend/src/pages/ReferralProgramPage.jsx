import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Users, Store, Bike, ShieldAlert, CheckCircle2, HelpCircle } from 'lucide-react';
import api from '../services/api';

export default function ReferralProgramPage() {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    api
      .get('/referrals/info')
      .then((res) => setInfo(res.data?.data || null))
      .catch(() => setInfo(null));
  }, []);

  const custPct = info?.customer_reward_percent ?? 20;
  const restDays = info?.restaurant_reward_days ?? 7;
  const riderDays = info?.rider_reward_days ?? 7;
  const maxPerMonth = info?.max_rewards_per_month ?? 5;

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-orange-600 p-8 text-white shadow-lg sm:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
          <Gift className="h-4 w-4" /> BiteBox Referral Program
        </span>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-5xl">
          Invite Friends, Restaurants &amp; Riders. Earn Real Rewards.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-white/85 sm:text-base">
          Share your unique referral link via WhatsApp or social media. Once your referred contact completes their first valid delivered order, your reward activates automatically.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/login?mode=register"
            className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-slate-900 hover:bg-orange-50"
          >
            Get My Referral Code
          </Link>
          <Link
            to="/packages"
            className="rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/20"
          >
            View Partner Plans
          </Link>
        </div>
      </div>

      {/* Reward Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-slate-900">Customer Referrals</h2>
          <p className="mt-2 text-3xl font-extrabold text-orange-600">{custPct}% Off</p>
          <p className="mt-2 text-sm text-slate-600">
            Invite another customer. When they complete their first valid delivered order, you receive a one-time {custPct}% discount on your next order (platform-funded).
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
            <Store className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-slate-900">Restaurant Referrals</h2>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600">{restDays} Free Days</p>
          <p className="mt-2 text-sm text-slate-600">
            Refer another restaurant. After their first delivered customer order, your active subscription extends by {restDays} days — or you receive a {restDays}-day Trial package automatically.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
            <Bike className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-slate-900">Rider Referrals</h2>
          <p className="mt-2 text-3xl font-extrabold text-blue-600">{riderDays} Free Days</p>
          <p className="mt-2 text-sm text-slate-600">
            Refer a new rider. Once they deliver their first valid order, your active rider plan extends by {riderDays} days — or you receive a {riderDays}-day Trial package automatically.
          </p>
        </div>
      </div>

      {/* How It Works */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-extrabold text-slate-900">How It Works</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { step: '1', title: 'Share Your Code', desc: 'Copy your unique code or link from your dashboard and share via WhatsApp or social media.' },
            { step: '2', title: 'Same-Type Signup', desc: 'Your friend registers as the same account type (customer, restaurant, or rider) using your code.' },
            { step: '3', title: 'First Order Delivered', desc: 'As soon as their first valid order is delivered (not cancelled/failed), your reward unlocks automatically.' },
          ].map((item) => (
            <div key={item.step} className="rounded-xl bg-slate-50 p-4">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-sm font-extrabold text-white">
                {item.step}
              </span>
              <h3 className="mt-3 font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Eligibility & Rules */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Eligibility &amp; Reward Rules
          </h2>
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            <li>• Same-type referrals only (customer-to-customer, restaurant-to-restaurant, rider-to-rider).</li>
            <li>• Up to <strong>{maxPerMonth} successful referral rewards per month</strong> per account.</li>
            <li>• Customer {custPct}% reward applies once on a single order and follows our 1-promotion-per-order rule (highest discount wins).</li>
            <li>• Cancelled, refunded, failed, or fraudulent orders do not trigger rewards.</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <HelpCircle className="h-5 w-5 text-orange-500" /> Frequently Asked Questions
          </h2>
          <div className="mt-4 space-y-3 text-sm">
            <div>
              <p className="font-bold text-slate-900">When is my reward issued?</p>
              <p className="text-xs text-slate-600">Automatically when the referred account completes its first delivered order.</p>
            </div>
            <div>
              <p className="font-bold text-slate-900">Can I combine my 20% reward with a coupon?</p>
              <p className="text-xs text-slate-600">Only one promotion applies per order — BiteBox automatically applies whichever gives you the highest savings.</p>
            </div>
            <div>
              <p className="font-bold text-slate-900">What if my restaurant or rider subscription is expired?</p>
              <p className="text-xs text-slate-600">You automatically receive a {restDays}-day Trial package instead of losing your reward.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Terms & Fraud Policy */}
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
        <h2 className="flex items-center gap-2 font-extrabold">
          <ShieldAlert className="h-5 w-5 text-red-600" /> Terms, Conditions &amp; Anti-Fraud Policy
        </h2>
        <p className="mt-2 leading-relaxed">
          {info?.terms_and_conditions ||
            'BiteBox reserves the right to suspend or permanently block customer, restaurant, or rider accounts involved in fraudulent activity or referral program misuse. Subject to applicable terms, laws, and refund obligations, misuse may also result in cancellation of referral rewards and active subscriptions.'}
        </p>
      </div>
    </div>
  );
}
