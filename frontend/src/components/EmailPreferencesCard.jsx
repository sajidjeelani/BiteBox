import { useEffect, useState } from 'react';
import { Mail, Save, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

const PREF_LABELS = [
  { key: 'new_order', label: 'New Order Emails', desc: 'Receive an email whenever a new order is placed.' },
  { key: 'order_processing', label: 'Order Processing Updates', desc: 'Confirmed, Preparing, Ready, and Picked Up updates.' },
  { key: 'order_delivered', label: 'Order Delivered Emails', desc: 'Confirmation email when an order is delivered.' },
  { key: 'order_cancelled', label: 'Order Cancelled Emails', desc: 'Alert email when an order is cancelled.' },
  { key: 'subscription_updates', label: 'Subscription & Plan Emails', desc: 'Subscription request submissions and approvals.' },
  { key: 'reports_updates', label: 'Reports & Support Updates', desc: 'Admin responses to submitted reports.' },
];

export default function EmailPreferencesCard() {
  const [email, setEmail] = useState('');
  const [prefs, setPrefs] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api
      .get('/email-preferences')
      .then((res) => {
        setEmail(res.data?.data?.email || '');
        setPrefs(res.data?.data?.preferences || {});
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setNotice('');
    try {
      const res = await api.put('/email-preferences', prefs);
      setPrefs(res.data?.data?.preferences || prefs);
      setNotice('Email preferences saved.');
      setTimeout(() => setNotice(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-orange-500" />
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Email Notification Preferences</h3>
            {email && <p className="text-[11px] text-slate-500">Sent to: {email}</p>}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-500 disabled:opacity-60"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save'}</span>
        </button>
      </div>

      {notice && (
        <div className="mb-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>{notice}</span>
        </div>
      )}

      <div className="space-y-2">
        {PREF_LABELS.map((item) => (
          <label
            key={item.key}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
          >
            <div>
              <p className="text-xs font-bold text-slate-800">{item.label}</p>
              <p className="text-[11px] text-slate-500">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={prefs[item.key] !== false}
              onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
              className="h-4 w-4 accent-orange-500"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
