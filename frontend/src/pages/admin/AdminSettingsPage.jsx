import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Power, CheckCircle2, AlertTriangle } from 'lucide-react';
import api from '../../services/api';

export default function AdminSettingsPage() {
  const { setStoreStatus } = useOutletContext();
  const [accepting, setAccepting] = useState(true);
  const [closeReason, setCloseReason] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api.get('/admin/settings').then((res) => {
      const s = res.data?.data?.store_status;
      if (s) {
        setAccepting(Boolean(s.accepting_orders));
        setCloseReason(s.close_reason || '');
      }
    });
  }, []);

  const save = async (nextAccepting) => {
    const res = await api.put('/admin/settings/orders-status', {
      accepting_orders: nextAccepting,
      close_reason: closeReason,
    });
    const updated = res.data?.data;
    setAccepting(Boolean(updated.accepting_orders));
    setStoreStatus(updated);
    setNotice(res.data?.message || 'Saved.');
    setTimeout(() => setNotice(''), 3500);
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Business & Order Setup</h1>
        <p className="text-xs text-slate-500">
          Temporarily pause accepting all orders across BiteBox and show a live inline alert banner on the customer storefront.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">Platform Order Acceptance</h2>
            <p className="text-xs text-slate-500">
              {accepting
                ? 'Customers can currently browse and place orders.'
                : 'New orders are currently BLOCKED on checkout & API.'}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${accepting ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            {accepting ? 'OPEN' : 'CLOSED'}
          </span>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Close Reason Message (displayed inline at the top of the storefront)
          </label>
          <textarea
            rows={3}
            value={closeReason}
            onChange={(e) => setCloseReason(e.target.value)}
            placeholder="e.g. Heavy rain in Sukkur — we are temporarily pausing deliveries for 30 minutes."
            className="w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-orange-400"
          />
        </div>

        {!accepting && closeReason && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>Preview Banner: {closeReason}</span>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => save(true)}
            className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <Power className="h-3.5 w-3.5" /> Open Orders
          </button>
          <button
            type="button"
            onClick={() => save(false)}
            className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
          >
            <Power className="h-3.5 w-3.5" /> Close All Orders
          </button>
        </div>
      </div>
    </div>
  );
}
