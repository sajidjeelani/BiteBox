import { useEffect, useState } from 'react';
import { Bike, Plus, X, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

export default function AdminDriversPage() {
  const [drivers, setDrivers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: 'Password123!' });
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await api.get('/admin/drivers');
    setDrivers(res.data?.data || []);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleOnline = async (d) => {
    await api.patch(`/admin/drivers/${d.id}/toggle-online`);
    load();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/admin/drivers', form);
    setModalOpen(false);
    setForm({ name: '', email: '', phone: '', password: 'Password123!' });
    setNotice('Driver registered successfully.');
    setTimeout(() => setNotice(''), 3000);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Deliverymen / Drivers</h1>
          <p className="text-xs text-slate-500">Track online fleet status and register new riders.</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white">
          <Plus className="h-4 w-4" /> Add Driver
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
        {drivers.map((d) => (
          <div key={d.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${d.is_online ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  <Bike className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-extrabold text-slate-900">{d.name}</p>
                  <p className="text-[11px] text-slate-500">{d.phone}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleOnline(d)}
                className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                  d.is_online ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {d.is_online ? 'Online' : 'Offline'}
              </button>
            </div>
            <div className="mt-3 flex justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
              <span>Active: <strong className="text-slate-800">{d.active_orders}</strong></span>
              <span>Delivered: <strong className="text-slate-800">{d.delivered_orders}</strong></span>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleCreate} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-xs space-y-3">
            <div className="flex items-center justify-between"><h3 className="text-base font-extrabold">Add New Driver</h3><button type="button" onClick={() => setModalOpen(false)}><X className="h-4 w-4" /></button></div>
            <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border px-4 py-2 font-bold">Cancel</button>
              <button type="submit" className="rounded-xl bg-orange-500 px-4 py-2 font-bold text-white">Save Driver</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
