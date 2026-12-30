import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, X, Sparkles, Store, Bike, CheckCircle2, Send } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

export default function PackagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const { formatPrice } = useSettings();

  const initialTab = searchParams.get('type') === 'deliveryman' || searchParams.get('type') === 'rider'
    ? 'deliveryman'
    : 'restaurant';

  const [tab, setTab] = useState(initialTab);
  const [packages, setPackages] = useState([]);
  const [mySub, setMySub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [form, setForm] = useState({
    applicant_name: '',
    applicant_email: '',
    applicant_phone: '',
    applicant_cnic: '',
    business_name: '',
    city: 'Sukkur',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/packages')
      .then((res) => {
        if (active) setPackages(res.data?.data || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (isAuthenticated) {
      api
        .get('/my-subscription')
        .then((res) => {
          if (active) setMySub(res.data?.data || null);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const switchTab = (next) => {
    setTab(next);
    setSearchParams({ type: next === 'deliveryman' ? 'rider' : 'restaurant' });
  };

  const openSubscribe = (pkg) => {
    setSelectedPkg(pkg);
    setError('');
    setForm({
      applicant_name: user?.name || '',
      applicant_email: user?.email || '',
      applicant_phone: user?.phone || '',
      applicant_cnic: '',
      payment_reference: '',
      request_type: mySub?.active_package?.id === pkg.id ? 'renewal' : 'subscribe',
      business_name: '',
      city: user?.city?.name || 'Sukkur',
      notes: '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPkg) return;
    setSubmitting(true);
    setError('');
    try {
      await api.post('/subscription-requests', {
        package_id: selectedPkg.id,
        ...form,
      });
      setNotice(`Subscription request for ${selectedPkg.name} sent to Admin for review.`);
      setSelectedPkg(null);
      if (isAuthenticated) {
        const res = await api.get('/my-subscription');
        setMySub(res.data?.data || null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit subscription request.');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = packages.filter((p) => p.target_type === tab);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600">
          <Sparkles className="h-3.5 w-3.5" />
          Monthly Subscription Plans
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
          Choose the Right BiteBox Plan
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500">
          Start free with a 7-day Trial or Basic plan, or upgrade for higher order limits, web portal access, and faster digital payouts.
        </p>

        <div className="mt-6 inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => switchTab('restaurant')}
            className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition ${
              tab === 'restaurant' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Store className="h-4 w-4" />
            <span>Restaurants</span>
          </button>
          <button
            type="button"
            onClick={() => switchTab('deliveryman')}
            className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition ${
              tab === 'deliveryman' ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Bike className="h-4 w-4" />
            <span>Riders</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="mx-auto mt-6 flex max-w-2xl items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {mySub?.active_package && (
        <div className="mx-auto mt-6 max-w-3xl rounded-2xl border border-orange-200 bg-orange-50/70 p-4 text-xs text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Current Active Plan:</strong> {mySub.active_package.name}
              {mySub.subscription_ends_at ? ` (Valid until ${mySub.subscription_ends_at})` : ''}
            </span>
            <span className="font-bold text-orange-700">
              Orders this month: {mySub.usage?.orders_this_month ?? 0}
              {mySub.active_package.max_orders != null ? ` / ${mySub.active_package.max_orders}` : ' (Unlimited)'}
              {mySub.active_package.target_type === 'restaurant'
                ? ` • Menu items: ${mySub.usage?.menu_items_count ?? 0}${
                    mySub.active_package.max_menu_items != null
                      ? ` / ${mySub.active_package.max_menu_items}`
                      : ' (Unlimited)'
                  }`
                : ''}
            </span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading plans...</div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((pkg) => {
            const isGold = pkg.slug.includes('gold');
            const isTrial = pkg.is_trial;
            const isCurrent = mySub?.active_package?.id === pkg.id;

            return (
              <div
                key={pkg.id}
                className={`flex flex-col rounded-2xl border p-6 shadow-xs transition ${
                  isGold
                    ? 'border-orange-500 bg-slate-900 text-white'
                    : isTrial
                      ? 'border-emerald-300 bg-white'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold">{pkg.name}</h2>
                  {isGold && (
                    <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Best Value
                    </span>
                  )}
                  {isTrial && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                      7 Days Free
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <span className="text-3xl font-black">
                    {pkg.price === 0 ? 'Free' : formatPrice(pkg.price)}
                  </span>
                  <span className={`ml-1 text-xs ${isGold ? 'text-slate-300' : 'text-slate-500'}`}>
                    / {pkg.duration_days === 7 ? '7 days' : 'month'}
                  </span>
                </div>

                <p className={`mt-2 text-xs ${isGold ? 'text-slate-300' : 'text-slate-500'}`}>
                  {pkg.description}
                </p>

                <ul className="mt-5 flex-1 space-y-2.5 text-xs">
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>
                      {pkg.max_orders == null
                        ? 'Unlimited allowed orders'
                        : `Max ${pkg.max_orders} allowed orders`}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>Order Notifications</span>
                  </li>
                  <li className="flex items-start gap-2">
                    {pkg.web_portal_access ? (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    <span className={!pkg.web_portal_access ? 'opacity-60 line-through' : ''}>
                      Web Portal Access
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{pkg.cod_payout_label || 'Instant Cash on COD delivery'}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>
                      {pkg.digital_payout_days === 0
                        ? 'Same day Cash receive on Digital Payments'
                        : `${pkg.digital_payout_days} Days Cash receive on Digital Payments`}
                    </span>
                  </li>
                  {pkg.target_type === 'restaurant' && (
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>
                        {pkg.max_menu_items == null
                          ? 'Unlimited Menu Items'
                          : `${pkg.max_menu_items} Menu Items`}
                      </span>
                    </li>
                  )}
                  {pkg.requires_cnic && (
                    <li className="flex items-start gap-2 font-bold text-rose-600">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      <span>Valid CNIC required to subscribe</span>
                    </li>
                  )}
                </ul>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => openSubscribe(pkg)}
                  className={`mt-6 w-full rounded-xl py-2.5 text-xs font-extrabold transition ${
                    isCurrent
                      ? 'cursor-default bg-emerald-100 text-emerald-700'
                      : isGold
                        ? 'bg-orange-500 text-white hover:bg-orange-600'
                        : 'bg-slate-900 text-white hover:bg-orange-500'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : 'Subscribe'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {selectedPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Subscribe to {selectedPkg.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedPkg.price === 0 ? 'Free' : formatPrice(selectedPkg.price)} •{' '}
                  {selectedPkg.target_type === 'restaurant' ? 'Restaurant Plan' : 'Rider Plan'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            {selectedPkg.requires_cnic && (
              <div className="mt-4 text-xs">
                <label className="mb-1 block font-bold text-rose-700">
                  Valid CNIC Number * (Required for {selectedPkg.name})
                </label>
                <input
                  required
                  value={form.applicant_cnic}
                  onChange={(e) => setForm({ ...form, applicant_cnic: e.target.value })}
                  placeholder="e.g. 45504-1234567-8"
                  className="w-full rounded-xl border border-rose-300 bg-rose-50/40 px-3 py-2 outline-none focus:border-rose-500"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Admin will verify this 13-digit Pakistani CNIC before activating your plan.
                </p>
              </div>
            )}

            {isAuthenticated ? (
              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="font-bold text-slate-800">{user?.name}</p>
                  <p className="text-slate-600">{user?.email}</p>
                  {user?.phone && <p className="text-slate-600">{user.phone}</p>}
                  <p className="mt-1 text-[11px] text-emerald-700">
                    Your account details will be sent automatically to Admin for activation.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Notes (optional)</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Payment reference or message for Admin..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Full Name *</label>
                  <input
                    required
                    value={form.applicant_name}
                    onChange={(e) => setForm({ ...form, applicant_name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Email *</label>
                  <input
                    required
                    type="email"
                    value={form.applicant_email}
                    onChange={(e) => setForm({ ...form, applicant_email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Phone *</label>
                  <input
                    required
                    value={form.applicant_phone}
                    onChange={(e) => setForm({ ...form, applicant_phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                {selectedPkg.target_type === 'restaurant' && (
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Restaurant Name</label>
                    <input
                      value={form.business_name}
                      onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Notes (optional)</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? 'Sending...' : 'Submit Request'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
