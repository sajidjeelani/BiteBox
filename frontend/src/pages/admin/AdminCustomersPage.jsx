import { useEffect, useState } from 'react';
import { Star, ShieldCheck } from 'lucide-react';
import api from '../../services/api';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    api.get('/admin/customers').then((res) => setCustomers(res.data?.data || []));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Customers</h1>
        <p className="text-xs text-slate-500">Customer directory with verification status, client score, and order counts.</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3 text-center">Client Score</th>
              <th className="px-4 py-3 text-center">Orders</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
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
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
