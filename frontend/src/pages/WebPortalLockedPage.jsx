import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Smartphone,
  Sparkles,
  Check,
  ArrowRight,
  Home,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function WebPortalLockedPage({
  packageName = 'Basic',
  message = '',
  onClear,
}) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const isRider = user?.role === 'rider';
  const targetType = isRider ? 'rider' : 'restaurant';
  const appLabel = isRider ? 'BiteBox Rider App' : 'BiteBox Restaurant App';

  const unlocks = isRider
    ? [
        'Full Web Portal Access for deliveries & payouts',
        'Up to 200 (Silver) or Unlimited (Gold) monthly orders',
        '2-Day (Silver) or Same-day (Gold) digital payouts',
        'Priority order notifications & dashboard reports',
      ]
    : [
        'Full Web Portal Access for orders, menu & ads',
        'Up to 100 (Silver) or Unlimited (Gold) monthly orders',
        '25 (Silver) or Unlimited (Gold) menu items',
        '2-Day (Silver) or Same-day (Gold) digital payouts',
      ];

  const handleUpgrade = () => {
    if (onClear) onClear();
    navigate(`/packages?type=${targetType}`);
  };

  const handleHome = () => {
    if (onClear) onClear();
    navigate('/');
  };

  const handleLogout = async () => {
    if (onClear) onClear();
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 bg-slate-50">
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* Dark Branded Header */}
        <div className="relative bg-slate-900 px-6 py-8 sm:px-10 text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/20 px-3 py-1 text-[11px] font-bold text-orange-300 border border-orange-400/30">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Current Plan: {packageName}</span>
          </div>

          <div className="mt-5 flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-500 shadow-lg shadow-orange-500/30">
              <Lock className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Web Portal Access Restricted
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
                {message ||
                  `Your current ${packageName} plan does not include Web Portal Access. You can keep managing everything from the ${appLabel}, or upgrade your subscription anytime to unlock full web access.`}
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-10 space-y-6">
          {/* Mobile App Reassurance */}
          <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-emerald-900">
                Keep Working on the {appLabel}
              </h2>
              <p className="mt-0.5 text-xs text-emerald-800 leading-relaxed">
                Your account is active and working normally. Order notifications, live updates,
                and instant cash on COD deliveries continue to work on the mobile app with zero
                interruption.
              </p>
            </div>
          </div>

          {/* What Unlocks */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-orange-600">
              <Sparkles className="h-4 w-4" />
              <span>Included with Trial (7 Days), Silver &amp; Gold</span>
            </div>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {unlocks.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs text-slate-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={handleUpgrade}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
            >
              <span>View Plans &amp; Upgrade</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleHome}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs sm:text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <Home className="h-4 w-4" />
              <span>Back to Home</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs sm:text-sm font-bold text-rose-700 transition hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
