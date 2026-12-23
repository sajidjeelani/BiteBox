import { useEffect, useState } from 'react';
import { ShieldCheck, Plus, X, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

export default function AdminAdminsPage() {
  const [admins, setAdmins] = useState([]);
  const [available, setAvailable] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    is_super_admin: false,
    permissions: ['dashboard', 'live_orders'],
  });
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await api.get('/admin/admins');
    setAdmins(res.data?.data?.admins || []);
    setAvailable(res.data?.data?.available_permissions || []);
  };

  useEffect(() => {
    load();
  }, []);

  const togglePerm = (perm) => {
    setForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(perm)
        ? prev.permissions.filter((p) => p !== perm)
        : [...prev.permissions, perm],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/admin/admins', form);
    setModalOpen(false);
    setForm({ name: '', email: '', phone: '', password: '', is_super_admin: false, permissions: ['dashboard', 'live_orders'] });
    setNotice('Admin created with assigned permissions.');
    setTimeout(() => setNotice(''), 3000);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Admins & Permissions</h1>
          <p className="text-xs text-slate-500">Create admin accounts and assign granular access permissions.</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white">
          <Plus className="h-4 w-4" /> Create Admin
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 text-xs">
        {admins.map((a) => (
          <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-orange-400">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-extrabold text-slate-900">{a.name}</p>
                  <p className="text-[11px] text-slate-500">{a.email}</p>
                </div>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${a.is_super_admin ? 'bg-orange-100 text-orange-700' : 'bg-blue-50 text-blue-700'}`}>
                {a.is_super_admin ? 'Super Admin' : 'Admin'}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(a.is_super_admin ? ['All Access'] : a.permissions || []).map((p) => (
                <span key={p} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-700">
                  {p.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleCreate} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl text-xs space-y-3">
            <div className="flex items-center justify-between"><h3 className="text-base font-extrabold">Create Admin & Assign Permissions</h3><button type="button" onClick={() => setModalOpen(false)}><X className="h-4 w-4" /></button></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
              <input required type="password" minLength={6} placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2" />
            </div>

            <label className="flex items-center gap-2 font-bold text-slate-800 pt-1">
              <input type="checkbox" checked={form.is_super_admin} onChange={(e) => setForm({ ...form, is_super_admin: e.target.checked })} className="accent-orange-500" />
              Grant Super Admin (Full Unrestricted Access)
            </label>

            {!form.is_super_admin && (
              <div>
                <p className="mb-1.5 font-bold text-slate-700">Assigned Permissions</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {available.map((perm) => (
                    <label key={perm} className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 capitalize">
                      <input type="checkbox" checked={form.permissions.includes(perm)} onChange={() => togglePerm(perm)} className="accent-orange-500" />
                      <span>{perm.replace(/_/g, ' ')}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border px-4 py-2 font-bold">Cancel</button>
              <button type="submit" className="rounded-xl bg-orange-500 px-5 py-2 font-bold text-white">Create Admin</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
