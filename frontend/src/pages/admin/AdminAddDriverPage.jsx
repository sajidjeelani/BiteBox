import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Upload, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import LiveCameraCapture from '../../components/LiveCameraCapture';

export default function AdminAddDriverPage() {
  const navigate = useNavigate();
  const [cities, setCities] = useState([]);
  const [form, setForm] = useState({
    full_name: '',
    father_name: '',
    email: '',
    phone: '',
    password: '',
    city_id: '',
    address: '',
    cnic_number: '',
    licence_number: '',
    vehicle_type: 'bike',
    vehicle_number: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
  });
  const [files, setFiles] = useState({ nic_front: null, nic_back: null, licence: null });
  const [livePhotoBase64, setLivePhotoBase64] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api.get('/cities').then((res) => {
      const list = res.data?.data || [];
      setCities(list);
      if (list[0]) setForm((prev) => ({ ...prev, city_id: String(list[0].id) }));
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (files.nic_front) fd.append('nic_front', files.nic_front);
      if (files.nic_back) fd.append('nic_back', files.nic_back);
      if (files.licence) fd.append('licence', files.licence);
      if (livePhotoBase64) fd.append('live_photo_base64', livePhotoBase64);

      const res = await api.post('/admin/drivers', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setNotice('Deliveryman registered successfully.');
      const newId = res.data?.data?.id;
      setTimeout(() => navigate(newId ? `/admin/drivers/${newId}` : '/admin/drivers'), 800);
    } catch (err) {
      const firstErr = err.response?.data?.errors
        ? Object.values(err.response.data.errors)[0]?.[0]
        : null;
      setError(firstErr || err.response?.data?.message || 'Could not add deliveryman.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5 pb-10">
      <div className="flex items-center gap-3">
        <Link
          to="/admin/drivers"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Add New Deliveryman</h1>
          <p className="text-xs text-slate-500">
            Register a rider directly with personal details, documents, and live camera photo.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700">
          <AlertTriangle className="h-4 w-4" /> {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs text-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-bold text-slate-700">Full Name *</label>
            <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Father&apos;s Name</label>
            <input value={form.father_name} onChange={(e) => setForm({ ...form, father_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Phone *</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Email *</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Password *</label>
            <input required type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">City</label>
            <select value={form.city_id} onChange={(e) => setForm({ ...form, city_id: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-orange-400">
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">CNIC / NIC Number</label>
            <input value={form.cnic_number} onChange={(e) => setForm({ ...form, cnic_number: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Driving Licence Number</label>
            <input value={form.licence_number} onChange={(e) => setForm({ ...form, licence_number: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Vehicle Type</label>
            <select value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-orange-400">
              <option value="bike">Motorbike</option>
              <option value="bicycle">Bicycle</option>
              <option value="rickshaw">Rickshaw</option>
              <option value="car">Car</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Vehicle Plate Number</label>
            <input value={form.vehicle_number} onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-bold text-slate-700">Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Emergency Contact Name</label>
            <input value={form.emergency_contact_name} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Emergency Contact Phone</label>
            <input value={form.emergency_contact_phone} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { key: 'nic_front', label: 'NIC Front Photo' },
            { key: 'nic_back', label: 'NIC Back Photo' },
            { key: 'licence', label: 'Driving Licence' },
          ].map(({ key, label }) => (
            <label key={key} className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center hover:border-orange-400">
              <Upload className="mb-1 h-4 w-4 text-slate-400" />
              <span className="font-bold text-slate-800">{label}</span>
              <span className="mt-0.5 truncate max-w-full text-[10px] text-slate-500">
                {files[key] ? files[key].name : 'Upload image'}
              </span>
              <input type="file" accept="image/*" onChange={(e) => setFiles((p) => ({ ...p, [key]: e.target.files?.[0] || null }))} className="hidden" />
            </label>
          ))}
        </div>

        <LiveCameraCapture
          value={livePhotoBase64}
          onChange={setLivePhotoBase64}
          label="Live Photo (Camera Capture)"
        />

        <div className="flex justify-end gap-2">
          <Link to="/admin/drivers" className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-700">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-orange-500 px-5 py-2 font-bold text-white hover:bg-orange-600 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Add Deliveryman'}
          </button>
        </div>
      </form>
    </div>
  );
}
