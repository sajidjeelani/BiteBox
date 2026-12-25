import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Eye, Printer, MapPin, Phone } from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import OrderQuickViewModal from '../../components/OrderQuickViewModal';

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  ordered: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-sky-100 text-sky-800',
  preparing: 'bg-orange-100 text-orange-800',
  ready_for_pickup: 'bg-indigo-100 text-indigo-800',
  out_for_delivery: 'bg-blue-100 text-blue-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

function fmtTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function VendorLiveOrdersPage() {
  const { formatPrice } = useSettings();
  const [orders, setOrders] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [quickViewOrder, setQuickViewOrder] = useState(null);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/vendor/orders', {
        params: { status: 'active', today: 1 },
      });
      setOrders(res.data?.data?.orders || []);
      setStatuses(res.data?.data?.statuses || []);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    load(false);
    const onUpdated = () => load(true);
    window.addEventListener('bitebox:vendor-orders-updated', onUpdated);
    const timer = setInterval(() => load(true), 4000);
    return () => {
      window.removeEventListener('bitebox:vendor-orders-updated', onUpdated);
      clearInterval(timer);
    };
  }, []);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/vendor/orders/${orderId}/status`, { status: nextStatus });
      if (nextStatus === 'delivered' || nextStatus === 'cancelled') {
        setNotice(
          nextStatus === 'delivered'
            ? 'Order delivered — moved to Orders & Invoices.'
            : 'Order cancelled — moved to Orders & Invoices.'
        );
      } else {
        setNotice('Order status updated.');
      }
      setTimeout(() => setNotice(''), 3500);
      load(true);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-3 w-3 shrink-0 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <div>
            <h1 className="text-sm font-extrabold text-slate-900">
              Live Orders — Today&apos;s Active Kitchen Queue
            </h1>
            <p className="text-[11px] text-slate-500">
              Shows only today&apos;s active orders. Delivered and cancelled orders move automatically to Orders &amp; Invoices.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">
            {orders.length} Active Today
          </span>
          <Link
            to="/vendor/orders"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            All Orders &amp; Invoices
          </Link>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {/* Active Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm font-semibold text-slate-500">
            Loading today&apos;s active orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center">
            <Clock className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-700">
              No active orders right now
            </p>
            <p className="mt-1 text-xs text-slate-500">
              New approved orders for today will appear here automatically without refreshing.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Order #</th>
                  <th className="px-4 py-3 font-bold">Placed</th>
                  <th className="px-4 py-3 font-bold">Customer</th>
                  <th className="px-4 py-3 font-bold">Items</th>
                  <th className="px-4 py-3 font-bold text-right">Total</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <select
                        disabled={updatingId === o.id}
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.id, e.target.value)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold outline-none disabled:opacity-60 ${
                          STATUS_BADGE[o.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {statuses.map((s) => (
                          <option key={s.value} value={s.value} className="bg-white text-slate-800">
                            {s.label}
                          </option>
                        ))}
                      </select>
                      {o.driver_status_label && (
                        <div className="mt-1">
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200/70 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            Driver: {o.driver_status_label}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setQuickViewOrder(o)}
                        className="font-extrabold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {o.order_number}
                      </button>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {fmtTime(o.placed_at)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">
                        {o.delivery_recipient_name || o.customer?.name || 'Customer'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                        {o.delivery_phone && (
                          <span className="inline-flex items-center gap-0.5">
                            <Phone className="h-3 w-3" /> {o.delivery_phone}
                          </span>
                        )}
                        {o.delivery_area && (
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="h-3 w-3" /> {o.delivery_area}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5 text-[11px] text-slate-700">
                        {(o.items || []).slice(0, 2).map((item, idx) => (
                          <p key={idx} className="truncate max-w-[200px]">
                            <span className="font-bold">{item.quantity}x</span> {item.item_name}
                          </p>
                        ))}
                        {(o.items || []).length > 2 && (
                          <p className="text-[10px] font-semibold text-slate-400">
                            +{o.items.length - 2} more
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <p className="font-extrabold text-slate-900">
                        {formatPrice(o.total_amount)}
                      </p>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        {o.payment_method === 'cod' ? 'COD' : o.payment_method}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/vendor/orders/${o.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                          title="View order"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <OrderQuickViewModal
        order={quickViewOrder}
        onClose={() => setQuickViewOrder(null)}
        detailUrl={quickViewOrder ? `/vendor/orders/${quickViewOrder.id}` : undefined}
      />
    </div>
  );
}
