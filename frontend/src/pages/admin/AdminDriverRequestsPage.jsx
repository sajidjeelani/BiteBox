import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Eye, X, Bike } from 'lucide-react';
import api from '../../services/api';

export default function AdminDriverRequestsPage() {
  const [status, setStatus] = useState('pending');
  const [requests, setRequests] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [previewImg, setPreviewImg] = useState(null);
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await api.get('/admin/driver-requests', { params: { status } });
    setRequests(res.data?.data?.requests || []);
    setCounts(res.data?.data?.counts || { pending: 0, approved: 0, rejected: 0 });
  };

  useEffect(() => {
    load();
  }, [status]);

  const handleReview = async (id, action) => {
    const res = await api.patch(`/admin/driver-requests/${id}/review`, {
      action,
      admin_note: note,
    });
    setSelected(null);
    setNote('');
    setNotice(res.data?.message || `Application ${action}d.`);
    setTimeout(() => setNotice(''), 3500);
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">New Join Requests</h1>
        <p className="text-xs text-slate-500">
          Review driver applications, inspect NIC, driving licence &amp; live camera photo, then approve or reject.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      <div className="flex gap-2">
        {[
          { key: 'pending', label: `Pending (${counts.pending})` },
          { key: 'approved', label: `Approved (${counts.approved})` },
          { key: 'rejected', label: `Rejected (${counts.rejected})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatus(tab.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              status === tab.key
                ? 'bg-orange-500 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Phone &amp; Email</th>
                <th className="px-4 py-3">CNIC / Licence</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No {status} driver join requests.
                  </td>
                </tr>
              )}
              {requests.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      {r.live_photo_path ? (
                        <img src={r.live_photo_path} alt={r.full_name} className="h-9 w-9 rounded-full object-cover border border-slate-200" />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-500">
                          {r.full_name.charAt(0)}
                        </span>
                      )}
                      <div>
                        <p className="font-extrabold text-slate-900">{r.full_name}</p>
                        <p className="text-[10px] text-slate-500">{r.city?.name || 'Sukkur'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{r.phone}</p>
                    <p className="text-[10px] text-slate-500">{r.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{r.cnic_number}</p>
                    <p className="text-[10px] text-slate-500">Lic: {r.licence_number}</p>
                  </td>
                  <td className="px-4 py-3 capitalize">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Bike className="h-3.5 w-3.5 text-slate-400" /> {r.vehicle_type} {r.vehicle_number ? `(${r.vehicle_number})` : ''}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                      r.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : r.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => { setSelected(r); setNote(r.admin_note || ''); }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-orange-300 hover:text-orange-600"
                    >
                      <Eye className="h-3.5 w-3.5" /> Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{selected.full_name}</h3>
                <p className="text-[11px] text-slate-500">Father: {selected.father_name || '—'} • {selected.phone} • {selected.email}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)}><X className="h-4 w-4 text-slate-500" /></button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 bg-slate-50 rounded-xl p-3">
              <div><span className="text-slate-500">CNIC:</span> <strong>{selected.cnic_number}</strong></div>
              <div><span className="text-slate-500">Licence:</span> <strong>{selected.licence_number}</strong></div>
              <div className="capitalize"><span className="text-slate-500">Vehicle:</span> <strong>{selected.vehicle_type} {selected.vehicle_number}</strong></div>
              <div className="col-span-2"><span className="text-slate-500">Address:</span> <strong>{selected.address || '—'}</strong></div>
              <div><span className="text-slate-500">Emergency:</span> <strong>{selected.emergency_contact_phone || '—'}</strong></div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Live Photo', url: selected.live_photo_path },
                { label: 'NIC Front', url: selected.nic_front_path },
                { label: 'NIC Back', url: selected.nic_back_path },
                { label: 'Driving Licence', url: selected.licence_path },
              ].map((doc) => (
                <div key={doc.label} className="rounded-xl border border-slate-200 p-1.5">
                  <p className="mb-1 text-[10px] font-bold text-slate-600">{doc.label}</p>
                  <img
                    src={doc.url}
                    alt={doc.label}
                    onClick={() => setPreviewImg(doc)}
                    className="h-24 w-full cursor-pointer rounded-lg object-cover"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-700">Admin Note / Reason (optional)</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Verified documents and live photo match."
                className="w-full rounded-xl border border-slate-200 p-2.5 outline-none focus:border-orange-400"
              />
            </div>

            {selected.status === 'pending' && (
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleReview(selected.id, 'reject')}
                  className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-700"
                >
                  <XCircle className="h-4 w-4" /> Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleReview(selected.id, 'approve')}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" /> Approve &amp; Create Rider Account
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/80 p-4"
        >
          <div className="max-w-3xl rounded-2xl bg-white p-3" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-xs font-extrabold">{previewImg.label}</p>
              <button type="button" onClick={() => setPreviewImg(null)}><X className="h-4 w-4" /></button>
            </div>
            <img src={previewImg.url} alt={previewImg.label} className="max-h-[80vh] rounded-xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
