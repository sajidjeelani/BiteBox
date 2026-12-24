import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Eye, Star, FileCheck2, Bike } from 'lucide-react';
import api from '../../services/api';

export default function AdminDriversPage() {
  const [drivers, setDrivers] = useState([]);
  const [search, setSearch] = useState('');
  const [onlineFilter, setOnlineFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/drivers', {
        params: { search, online: onlineFilter },
      });
      setDrivers(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [search, onlineFilter]);

  const toggleOnline = async (id) => {
    await api.patch(`/admin/drivers/${id}/toggle-online`);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Deliveryman List</h1>
          <p className="text-xs text-slate-500">
            Click any driver to view complete details, uploaded documents, orders, and reviews.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/drivers/requests"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            New Join Requests
          </Link>
          <Link
            to="/admin/drivers/new"
            className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" /> Add New Deliveryman
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="flex flex-1 min-w-[200px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by driver name, phone, or email..."
            className="w-full bg-transparent text-xs outline-none"
          />
        </div>
        <div className="flex gap-1.5">
          {['all', 'online', 'offline'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setOnlineFilter(f)}
              className={`rounded-xl px-3 py-2 text-xs font-bold capitalize transition ${
                onlineFilter === f
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Drivers Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Vehicle &amp; CNIC</th>
                <th className="px-4 py-3">Docs</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    Loading drivers...
                  </td>
                </tr>
              )}
              {!loading && drivers.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No delivery drivers found.
                  </td>
                </tr>
              )}
              {!loading &&
                drivers.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3">
                      <Link
                        to={`/admin/drivers/${d.id}`}
                        className="flex items-center gap-2.5 group"
                      >
                        {d.live_photo_path ? (
                          <img
                            src={d.live_photo_path}
                            alt={d.name}
                            className="h-9 w-9 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-orange-600 font-extrabold">
                            {(d.name || 'D').charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <p className="font-extrabold text-slate-900 group-hover:text-orange-600">
                            {d.name}
                          </p>
                          <p className="text-[10px] text-slate-500">{d.city || 'Sukkur'}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{d.phone || '—'}</p>
                      <p className="text-[10px] text-slate-500">{d.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="flex items-center gap-1 font-semibold capitalize text-slate-800">
                        <Bike className="h-3.5 w-3.5 text-slate-400" />
                        {d.vehicle_type} {d.vehicle_number ? `(${d.vehicle_number})` : ''}
                      </p>
                      <p className="text-[10px] text-slate-500">{d.cnic_number || 'CNIC not uploaded'}</p>
                    </td>
                    <td className="px-4 py-3">
                      {d.has_documents ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <FileCheck2 className="h-3 w-3" /> Uploaded
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                          Missing
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{d.delivered_orders} delivered</p>
                      <p className="text-[10px] text-orange-600">{d.active_orders} active</p>
                    </td>
                    <td className="px-4 py-3">
                      {d.rating ? (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {d.rating}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">No reviews</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleOnline(d.id)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition ${
                          d.is_online
                            ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {d.is_online ? '● Online' : 'Offline'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/drivers/${d.id}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-orange-300 hover:text-orange-600"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
