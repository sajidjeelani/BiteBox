import { useCallback, useEffect, useState } from 'react';
import { Star, ShieldCheck, Ban, CheckCircle2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import BlockReasonModal from '../../components/BlockReasonModal';

export default function AdminCustomersPage() {
  const { user } = useAuth();
  const isSuperAdmin = Boolean(user?.is_super_admin);
  const [customers, setCustomers] = useState([]);
  const [blockTarget, setBlockTarget] = useState(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(() => {
    api.get('/admin/customers').then((res) => setCustomers(res.data?.data || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleBlockConfirm = async (reason) => {
    if (!blockTarget) return;
    setNotice('');
    try {
      const res = await api.patch(`/admin/users/${blockTarget.id}/block`, {
        blocked: blockTarget.willBlock,
        reason,
      });
      setNotice(res.data?.message || 'Customer status updated.');
      load();
    } catch (err) {
      setNotice(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Customers</h1>
        <p className="text-xs text-slate-500">Customer directory with verification status, client score, and order counts.</p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          {notice}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3 text-center">Client Score</th>
              <th className="px-4 py-3 text-center">Orders</th>
              <th className="px-4 py-3">Status</th>
              {isSuperAdmin && <th className="px-4 py-3 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => {
              const active = c.is_active !== false;
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{c.name}</div>
                    <div className="text-[10px] text-slate-500">{c.phone} • {c.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${c.phone_verified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      <ShieldCheck className="h-3 w-3" /> {c.phone_verified ? 'Phone Verified' : 'Unverified'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-bold">
                    <span className="inline-flex items-center gap-1 text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" /> {Number(c.client_score).toFixed(1)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-slate-800">{c.orders_count}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {active ? 'Active' : 'Blocked'}
                    </span>
                  </td>
                  {isSuperAdmin && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setBlockTarget({
                            id: c.id,
                            name: c.name,
                            label: 'Customer',
                            willBlock: active,
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold text-white ${
                          active ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                        }`}
                      >
                        {active ? <Ban className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                        {active ? 'Block' : 'Unblock'}
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <BlockReasonModal
        target={blockTarget}
        onClose={() => setBlockTarget(null)}
        onConfirm={handleBlockConfirm}
      />
    </div>
  );
}
