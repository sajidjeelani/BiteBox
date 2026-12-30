import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ReferralDashboardPanel from '../components/ReferralDashboardPanel';

export default function CustomerReferralsPage() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-extrabold text-slate-900">Sign in to view your referrals</h1>
          <p className="mt-2 text-sm text-slate-500">
            Access your unique referral code, track rewards, and invite friends to BiteBox.
          </p>
          <Link
            to="/login?redirect=/referrals"
            className="mt-6 inline-block rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-8 sm:px-6">
      <Link to="/profile" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-orange-600">
        <ArrowLeft className="h-4 w-4" /> Back to Profile
      </Link>
      <ReferralDashboardPanel type="customer" title="Customer Referral Program" />
    </div>
  );
}
