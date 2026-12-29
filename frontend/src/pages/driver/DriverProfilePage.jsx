import { useEffect, useState } from 'react';
import {
  Package,
  CheckCircle2,
  FileText,
  Bike,
  Lock,
  Send,
  AlertCircle,
  Save,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import EmailPreferencesCard from '../../components/EmailPreferencesCard';

const FIELD_OPTIONS = [
  { value: 'phone', label: 'Phone Number' },
  { value: 'vehicle_number', label: 'Number Plate Number' },
  { value: 'vehicle_type', label: 'Vehicle Type' },
  { value: 'address', label: 'Home Address' },
  { value: 'cnic_number', label: 'CNIC Number' },
  { value: 'licence_number', label: 'Driving Licence Number' },
  { value: 'emergency_contact_name', label: 'Emergency Contact Name' },
  { value: 'emergency_contact_phone', label: 'Emergency Contact Phone' },
  { value: 'live_photo', label: 'Live Photo (Request Replacement)' },
  { value: 'documents', label: 'Documents / Bike Docs / Plate Photo' },
  { value: 'other', label: 'Other' },
];

export default function DriverProfilePage() {
  const { formatPrice } = useSettings();
  const { refreshProfile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [accountForm, setAccountForm] = useState({ name: '', email: '' });
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountNotice, setAccountNotice] = useState(null);

  const [reqForm, setReqForm] = useState({
    field_name: 'phone',
    requested_value: '',
    reason: '',
  });
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqNotice, setReqNotice] = useState(null);

  const load = async () => {
    try {
      const res = await api.get('/driver/profile');
      const payload = res.data?.data || null;
      setData(payload);
      if (payload?.user) {
        setAccountForm({
          name: payload.profile?.full_name || payload.user.name || '',
          email: payload.user.email || '',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setAccountNotice(null);
    setSavingAccount(true);
    try {
      const res = await api.put('/driver/profile', accountForm);
      setAccountNotice({
        type: 'success',
        text: res.data?.message || 'Name and email updated successfully.',
      });
      await refreshProfile?.();
      load();
    } catch (err) {
      const firstErr = err.response?.data?.errors
        ? Object.values(err.response.data.errors)[0]?.[0]
        : null;
      setAccountNotice({
        type: 'error',
        text: firstErr || err.response?.data?.message || 'Could not update name and email.',
      });
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSubmitChangeRequest = async (e) => {
    e.preventDefault();
    setReqNotice(null);
    if (!reqForm.requested_value.trim()) {
      setReqNotice({ type: 'error', text: 'Please enter the new value or change details.' });
      return;
    }
    setSubmittingReq(true);
    try {
      const res = await api.post('/driver/change-requests', reqForm);
      setReqNotice({
        type: 'success',
        text: res.data?.message || 'Your edit request has been sent to Super Admin.',
      });
      setReqForm({ field_name: 'phone', requested_value: '', reason: '' });
      load();
    } catch (err) {
      setReqNotice({
        type: 'error',
        text: err.response?.data?.message || 'Could not submit change request.',
      });
    } finally {
      setSubmittingReq(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading profile...</div>;
  }

  const user = data?.user || {};
  const profile = data?.profile || {};
  const pkg = profile?.package;
  const changeRequests = data?.change_requests || [];

  const docs = [
    { label: 'Live Photo', url: profile?.live_photo_path },
    { label: 'NIC Front', url: profile?.nic_front_path },
    { label: 'NIC Back', url: profile?.nic_back_path },
    { label: 'Driving Licence', url: profile?.licence_path },
    { label: 'Bike Documents', url: profile?.bike_document_path },
    { label: 'Number Plate Photo', url: profile?.plate_photo_path },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Profile &amp; Package</h1>
        <p className="text-xs text-slate-500">
          After admin approval, you can update your name and email directly. Uploaded documents and other details are locked.
        </p>
      </div>

      {/* Editable Name & Email ONLY */}
      <form
        onSubmit={handleSaveAccount}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900">Account Details (Editable)</h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
            Name &amp; Email Only
          </span>
        </div>

        {accountNotice && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold ${
              accountNotice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {accountNotice.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{accountNotice.text}</span>
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={accountForm.name}
              onChange={(e) => setAccountForm((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-orange-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Email Address</label>
            <input
              type="email"
              required
              value={accountForm.email}
              onChange={(e) => setAccountForm((prev) => ({ ...prev, email: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-orange-400"
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={savingAccount}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {savingAccount ? 'Saving...' : 'Save Name & Email'}
          </button>
        </div>
      </form>

      {/* Assigned Package (Read-Only) */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Package className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
              Current Package (Assigned by Admin Only)
            </p>
            <h2 className="text-lg font-extrabold text-slate-900">
              {pkg ? pkg.name : 'No package assigned yet'}
            </h2>
            {pkg ? (
              <>
                <p className="mt-0.5 text-xs font-semibold text-slate-600">
                  {Number(pkg.price) === 0 ? 'Free' : formatPrice(pkg.price)} •{' '}
                  {pkg.duration_days > 0 ? `${pkg.duration_days} days cycle` : 'Unlimited duration'} •{' '}
                  {pkg.max_limit ? `Up to ${pkg.max_limit} orders/day` : 'Unlimited daily orders'}
                </p>
                {pkg.description && <p className="mt-1.5 text-xs text-slate-500">{pkg.description}</p>}
              </>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Contact your BiteBox administrator to have a deliveryman package assigned to your account.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Locked Rider Information */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Bike className="h-4 w-4 text-orange-500" /> Rider Information
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
            <Lock className="h-3 w-3" /> Locked (Request Admin to Edit)
          </span>
        </div>
        <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Phone</p>
            <p className="mt-0.5 font-bold text-slate-900">{user.phone || '—'}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">City</p>
            <p className="mt-0.5 font-bold text-slate-900">{user.city || 'Sukkur'}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Vehicle Type</p>
            <p className="mt-0.5 font-bold capitalize text-slate-900">{profile?.vehicle_type || 'bike'}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Number Plate Number</p>
            <p className="mt-0.5 font-bold text-slate-900">{profile?.vehicle_number || '—'}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">CNIC Number</p>
            <p className="mt-0.5 font-bold text-slate-900">{profile?.cnic_number || '—'}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Licence Number</p>
            <p className="mt-0.5 font-bold text-slate-900">{profile?.licence_number || '—'}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Joined</p>
            <p className="mt-0.5 font-bold text-slate-900">{user.created_at || '—'}</p>
          </div>
        </div>
      </div>

      {/* Uploaded Documents (Locked Read-Only) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <FileText className="h-4 w-4 text-slate-500" /> Verification Documents
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
            <Lock className="h-3 w-3" /> Cannot Re-upload Once Submitted
          </span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {docs.map((doc) => (
            <div key={doc.label} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {doc.url ? (
                <a href={doc.url} target="_blank" rel="noreferrer">
                  <img src={doc.url} alt={doc.label} className="h-36 w-full object-cover" />
                </a>
              ) : (
                <div className="flex h-36 items-center justify-center text-xs font-semibold text-slate-400">
                  Not uploaded
                </div>
              )}
              <div className="flex items-center justify-between px-3 py-2">
                <p className="text-[11px] font-bold text-slate-700">{doc.label}</p>
                {doc.url && <Lock className="h-3 w-3 text-slate-400" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Request Edit / Change to Super Admin */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-extrabold text-slate-900">Request Profile Change (Super Admin Approval)</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Need to update your phone number, number plate, bike documents, live photo, or anything else? Submit a request below for Super Admin review.
        </p>

        {reqNotice && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold ${
              reqNotice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {reqNotice.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{reqNotice.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmitChangeRequest} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">What do you want to change?</label>
            <select
              value={reqForm.field_name}
              onChange={(e) => setReqForm((prev) => ({ ...prev, field_name: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-orange-400"
            >
              {FIELD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">New Value / Requested Change *</label>
            <input
              type="text"
              required
              placeholder="e.g. New phone number or plate number"
              value={reqForm.requested_value}
              onChange={(e) => setReqForm((prev) => ({ ...prev, requested_value: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-orange-400"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-slate-700">Reason (Optional)</label>
            <textarea
              rows={2}
              placeholder="Briefly explain why you need this change..."
              value={reqForm.reason}
              onChange={(e) => setReqForm((prev) => ({ ...prev, reason: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-orange-400"
            />
          </div>
          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={submittingReq}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {submittingReq ? 'Sending...' : 'Send Request to Super Admin'}
            </button>
          </div>
        </form>

        {changeRequests.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Clock className="h-3.5 w-3.5 text-slate-400" /> My Change Requests
            </h3>
            <div className="mt-2.5 space-y-2">
              {changeRequests.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold capitalize text-slate-900">
                      {r.field_name.replace(/_/g, ' ')}: <span className="font-normal text-slate-600">{r.requested_value}</span>
                    </p>
                    {r.admin_note && (
                      <p className="mt-0.5 text-[11px] text-slate-500">Admin note: {r.admin_note}</p>
                    )}
                  </div>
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
              ))}
            </div>
          </div>
        )}
      </div>

      <EmailPreferencesCard />
    </div>
  );
}
