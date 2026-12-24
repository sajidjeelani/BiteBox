import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bike, Phone, Mail, MapPin, ShieldCheck, Star, X, FileText } from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';

export default function AdminDriverDetailPage() {
  const { id } = useParams();
  const { formatPrice } = useSettings();
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewImg, setPreviewImg] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/drivers/${id}`);
      setDriver(res.data?.data || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const toggleOnline = async () => {
    await api.patch(`/admin/drivers/${id}/toggle-online`);
    load();
  };

  if (loading) {
    return <div className="p-6 text-xs font-semibold text-slate-500">Loading driver details...</div>;
  }

  if (!driver) {
    return (
      <div className="p-6 text-xs">
        <p className="font-bold text-rose-600">Driver not found.</p>
        <Link to="/admin/drivers" className="mt-2 inline-block text-orange-600 font-bold">
          ← Back to Deliveryman List
        </Link>
      </div>
    );
  }

  const docs = [
    { label: 'Live Camera Photo', url: driver.documents?.live_photo },
    { label: 'NIC / CNIC Front', url: driver.documents?.nic_front },
    { label: 'NIC / CNIC Back', url: driver.documents?.nic_back },
    { label: 'Driving Licence', url: driver.documents?.licence },
  ];

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/drivers"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">{driver.name}</h1>
            <p className="text-xs text-slate-500">
              Deliveryman Profile &amp; Verified Documents
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleOnline}
          className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
            driver.is_online
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
          }`}
        >
          {driver.is_online ? '● Online (Click to Set Offline)' : 'Offline (Click to Set Online)'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Delivered Orders</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{driver.stats?.delivered_orders ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Active Orders</p>
          <p className="mt-1 text-2xl font-extrabold text-orange-600">{driver.stats?.active_orders ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Cancelled Orders</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{driver.stats?.cancelled_orders ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Average Rating</p>
          <p className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-amber-600">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            {driver.stats?.avg_rating ?? '—'}
          </p>
        </div>
      </div>

      {/* Profile Info */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs lg:col-span-2">
          <h2 className="border-b border-slate-100 pb-2 text-sm font-extrabold text-slate-900">
            Complete Personal &amp; Vehicle Details
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><span className="text-slate-500">Full Name:</span> <strong className="text-slate-900">{driver.name}</strong></div>
            <div><span className="text-slate-500">Father&apos;s Name:</span> <strong className="text-slate-900">{driver.father_name || '—'}</strong></div>
            <div className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400" /> <strong>{driver.phone || '—'}</strong></div>
            <div className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-slate-400" /> <strong>{driver.email}</strong></div>
            <div><span className="text-slate-500">CNIC / NIC Number:</span> <strong className="text-slate-900">{driver.cnic_number || '—'}</strong></div>
            <div><span className="text-slate-500">Licence Number:</span> <strong className="text-slate-900">{driver.licence_number || '—'}</strong></div>
            <div className="flex items-center gap-1.5 capitalize"><Bike className="h-3.5 w-3.5 text-slate-400" /> <strong>{driver.vehicle_type} {driver.vehicle_number ? `(${driver.vehicle_number})` : ''}</strong></div>
            <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-slate-400" /> <strong>{driver.city || 'Sukkur'}</strong></div>
            <div className="sm:col-span-2"><span className="text-slate-500">Address:</span> <strong className="text-slate-900">{driver.address || '—'}</strong></div>
            <div><span className="text-slate-500">Emergency Contact:</span> <strong className="text-slate-900">{driver.emergency_contact_name || '—'}</strong></div>
            <div><span className="text-slate-500">Emergency Phone:</span> <strong className="text-slate-900">{driver.emergency_contact_phone || '—'}</strong></div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col items-center text-center">
          {driver.documents?.live_photo ? (
            <img
              src={driver.documents.live_photo}
              alt={driver.name}
              onClick={() => setPreviewImg({ label: 'Live Camera Photo', url: driver.documents.live_photo })}
              className="h-36 w-36 cursor-pointer rounded-2xl border-2 border-orange-200 object-cover shadow-sm"
            />
          ) : (
            <div className="flex h-36 w-36 items-center justify-center rounded-2xl bg-slate-100 text-xs font-bold text-slate-400">
              No Live Photo
            </div>
          )}
          <p className="mt-3 text-sm font-extrabold text-slate-900">{driver.name}</p>
          <p className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 mt-1">
            <ShieldCheck className="h-3.5 w-3.5" /> Registered Rider
          </p>
          <p className="mt-1 text-[10px] text-slate-500">Joined: {driver.created_at || '—'}</p>
        </div>
      </div>

      {/* Uploaded Documents */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <FileText className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-extrabold text-slate-900">Uploaded Documents</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {docs.map((doc) => (
            <div key={doc.label} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <p className="mb-2 text-[11px] font-bold text-slate-700">{doc.label}</p>
              {doc.url ? (
                <img
                  src={doc.url}
                  alt={doc.label}
                  onClick={() => setPreviewImg(doc)}
                  className="h-36 w-full cursor-pointer rounded-lg border border-slate-200 bg-white object-cover transition hover:opacity-90"
                />
              ) : (
                <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-[11px] text-slate-400">
                  Not uploaded
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-extrabold text-slate-900">Recent Assigned Orders</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
              <tr>
                <th className="py-2">Order #</th>
                <th className="py-2">Restaurant</th>
                <th className="py-2">Area</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(driver.recent_orders || []).length === 0 && (
                <tr><td colSpan={5} className="py-4 text-center text-slate-400">No assigned orders yet.</td></tr>
              )}
              {(driver.recent_orders || []).map((o) => (
                <tr key={o.id}>
                  <td className="py-2 font-bold text-orange-600">
                    <Link to={`/admin/orders/${o.id}`}>{o.order_number}</Link>
                  </td>
                  <td className="py-2">{o.restaurant?.name || '—'}</td>
                  <td className="py-2">{o.delivery_area || '—'}</td>
                  <td className="py-2 capitalize">{String(o.status).replace(/_/g, ' ')}</td>
                  <td className="py-2 text-right font-bold">{formatPrice(o.total_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Document Lightbox */}
      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4"
        >
          <div className="relative max-w-3xl rounded-2xl bg-white p-3" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-xs font-extrabold text-slate-900">{previewImg.label}</p>
              <button type="button" onClick={() => setPreviewImg(null)}>
                <X className="h-4 w-4 text-slate-600" />
              </button>
            </div>
            <img src={previewImg.url} alt={previewImg.label} className="max-h-[80vh] rounded-xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
