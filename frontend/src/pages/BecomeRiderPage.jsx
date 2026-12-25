import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bike, CheckCircle2, Upload, AlertTriangle, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import { useSettings } from '../context/SettingsContext';
import LiveCameraCapture from '../components/LiveCameraCapture';

export default function BecomeRiderPage() {
  const { settings } = useSettings();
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
  const [files, setFiles] = useState({
    nic_front: null,
    nic_back: null,
    licence: null,
    bike_document: null,
    plate_photo: null,
  });
  const [livePhotoBase64, setLivePhotoBase64] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/cities').then((res) => {
      const list = res.data?.data || [];
      setCities(list);
      if (list[0]) {
        setForm((prev) => ({ ...prev, city_id: String(list[0].id) }));
      }
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!files.nic_front || !files.nic_back || !files.licence) {
      setError('Please upload NIC Front, NIC Back, and Driving Licence photos.');
      return;
    }
    if (!livePhotoBase64) {
      setError('Please capture your live photo using your mobile or laptop camera.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append('nic_front', files.nic_front);
      fd.append('nic_back', files.nic_back);
      fd.append('licence', files.licence);
      if (files.bike_document) fd.append('bike_document', files.bike_document);
      if (files.plate_photo) fd.append('plate_photo', files.plate_photo);
      fd.append('live_photo_base64', livePhotoBase64);

      await api.post('/driver-requests', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSubmitted(true);
    } catch (err) {
      const firstErr = err.response?.data?.errors
        ? Object.values(err.response.data.errors)[0]?.[0]
        : null;
      setError(firstErr || err.response?.data?.message || 'Could not submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-emerald-200 bg-white p-10 shadow-sm">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Application Received!</h1>
          <p className="mt-2 text-sm text-slate-600">
            Thank you for applying to ride with <strong>{settings.company_name || 'BiteBox'}</strong>. Our team will verify your NIC, driving licence, and live photo and activate your rider account shortly.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-sm">
          <Bike className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Become a {settings.company_name || 'BiteBox'} Rider
          </h1>
          <p className="text-xs text-slate-500">
            Submit your complete details, NIC, driving licence, and live camera photo for verification.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <section className="space-y-3">
          <h2 className="border-b border-slate-100 pb-2 text-sm font-extrabold text-slate-900">
            1. Personal &amp; Account Information
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Full Name *</label>
              <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Father&apos;s Name</label>
              <input value={form.father_name} onChange={(e) => setForm({ ...form, father_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Phone Number *</label>
              <input required placeholder="0300-1234567" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Email Address *</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Account Password *</label>
              <input required type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">City</label>
              <select value={form.city_id} onChange={(e) => setForm({ ...form, city_id: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-400">
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Home Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="border-b border-slate-100 pb-2 text-sm font-extrabold text-slate-900">
            2. Identity, Vehicle &amp; Emergency Contact
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">CNIC / NIC Number *</label>
              <input required placeholder="45504-1234567-1" value={form.cnic_number} onChange={(e) => setForm({ ...form, cnic_number: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Driving Licence Number *</label>
              <input required value={form.licence_number} onChange={(e) => setForm({ ...form, licence_number: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Vehicle Type *</label>
              <select value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-400">
                <option value="bike">Motorbike</option>
                <option value="bicycle">Bicycle</option>
                <option value="rickshaw">Rickshaw</option>
                <option value="car">Car</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Number Plate Number *</label>
              <input required={form.vehicle_type !== 'bicycle'} placeholder="e.g. SKR-1234" value={form.vehicle_number} onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Emergency Contact Name</label>
              <input value={form.emergency_contact_name} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Emergency Contact Phone</label>
              <input value={form.emergency_contact_phone} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400" />
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="border-b border-slate-100 pb-2 text-sm font-extrabold text-slate-900">
            3. Required Documents &amp; Live Camera Photo
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { key: 'nic_front', label: 'NIC Front Photo *' },
              { key: 'nic_back', label: 'NIC Back Photo *' },
              { key: 'licence', label: 'Driving Licence *' },
              { key: 'bike_document', label: 'Bike Registration / Documents' },
              { key: 'plate_photo', label: 'Number Plate Photo' },
            ].map(({ key, label }) => (
              <label
                key={key}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-orange-400"
              >
                <Upload className="mb-1.5 h-5 w-5 text-slate-400" />
                <span className="text-xs font-bold text-slate-800">{label}</span>
                <span className="mt-1 max-w-full truncate text-[10px] text-slate-500">
                  {files[key] ? files[key].name : 'Tap to upload image'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFiles((prev) => ({ ...prev, [key]: e.target.files?.[0] || null }))}
                  className="hidden"
                />
              </label>
            ))}
          </div>

          <LiveCameraCapture
            value={livePhotoBase64}
            onChange={setLivePhotoBase64}
            label="Live Selfie Photo (Mobile or Laptop Camera) *"
          />
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-orange-500 px-6 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-orange-600 disabled:opacity-60"
          >
            {submitting ? 'Submitting Application...' : 'Submit Rider Application'}
          </button>
        </div>
      </form>
    </div>
  );
}
