import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Store,
  MapPin,
  Phone,
  Bike,
  CheckCircle2,
  Banknote,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';

export default function DriverOrderDetailPage() {
  const { id } = useParams();
  const { formatPrice } = useSettings();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/driver/orders/${id}`);
      setOrder(res.data?.data || null);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleStatus = async (nextStatus) => {
    setUpdating(true);
    try {
      const res = await api.patch(`/driver/orders/${id}/status`, { status: nextStatus });
      setNotice(res.data?.message || 'Status updated.');
      setTimeout(() => setNotice(''), 3500);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading order details...</div>;
  }

  if (error || !order) {
    return (
      <div className="space-y-4">
        <Link to="/driver/orders" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back to Deliveries
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-bold text-rose-700">
          {error || 'Order not found.'}
        </div>
      </div>
    );
  }

  const isActive = !['delivered', 'cancelled'].includes(order.status);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/driver/orders" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-orange-600">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Deliveries
          </Link>
          <h1 className="mt-1 text-xl font-extrabold text-slate-900">{order.order_number}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {order.driver_status_label && isActive && (
            <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-700">
              Driver: {order.driver_status_label}
            </span>
          )}
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              order.status === 'delivered'
                ? 'bg-emerald-100 text-emerald-700'
                : order.status === 'cancelled'
                ? 'bg-rose-100 text-rose-700'
                : 'bg-orange-100 text-orange-700'
            }`}
          >
            {order.status_label}
          </span>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {/* Action Buttons (driver_status only; only delivered updates order status) */}
      {isActive && (
        <div className="flex flex-wrap gap-2">
          {!order.driver_status && (
            <button
              type="button"
              disabled={updating}
              onClick={() => handleStatus('at_restaurant')}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-amber-600 disabled:opacity-60"
            >
              <Store className="h-4 w-4" />
              At Restaurant
            </button>
          )}
          {order.driver_status === 'at_restaurant' && (
            <button
              type="button"
              disabled={updating}
              onClick={() => handleStatus('leaving_restaurant')}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              <Bike className="h-4 w-4" />
              Leaving Restaurant
            </button>
          )}
          {order.driver_status === 'leaving_restaurant' && (
            <button
              type="button"
              disabled={updating}
              onClick={() => handleStatus('delivered')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark as Delivered {order.payment_method === 'cod' ? `(Collect ${formatPrice(order.total_amount)})` : ''}
            </button>
          )}
        </div>
      )}

      {/* Pickup & Dropoff Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-orange-600">
            <Store className="h-4 w-4" /> Pickup Restaurant
          </p>
          <p className="mt-2 text-base font-extrabold text-slate-900">{order.restaurant?.name}</p>
          <p className="mt-1 text-xs text-slate-600">
            {order.restaurant?.address || order.restaurant?.area || 'Main branch'}
          </p>
          {order.restaurant?.phone && (
            <a
              href={`tel:${order.restaurant.phone}`}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Phone className="h-3.5 w-3.5" /> {order.restaurant.phone}
            </a>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
            <MapPin className="h-4 w-4" /> Customer Dropoff
          </p>
          <p className="mt-2 text-base font-extrabold text-slate-900">{order.customer?.name}</p>
          <p className="mt-1 text-xs text-slate-600">
            {order.customer?.address}
            {order.customer?.area ? `, ${order.customer.area}` : ''}
          </p>
          {order.customer?.landmark && (
            <p className="mt-0.5 text-[11px] text-slate-500">Landmark: {order.customer.landmark}</p>
          )}
          {isActive && order.customer?.phone && (
            <a
              href={`tel:${order.customer.phone}`}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Phone className="h-3.5 w-3.5" /> {order.customer.phone}
            </a>
          )}
        </div>
      </div>

      {/* Items & Payment */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:col-span-2">
          <h2 className="text-sm font-extrabold text-slate-900">Order Items</h2>
          <ul className="mt-3 divide-y divide-slate-100 text-xs">
            {(order.items || []).map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                <div>
                  <p className="font-bold text-slate-900">
                    {item.quantity}x {item.item_name}
                  </p>
                </div>
                <span className="font-bold text-slate-800">{formatPrice(item.total_price)}</span>
              </li>
            ))}
          </ul>
          {order.customer_notes && (
            <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
              <strong>Notes:</strong> {order.customer_notes}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <Banknote className="h-4 w-4 text-emerald-600" /> Payment Summary
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span>{formatPrice(order.delivery_fee)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-slate-900">
              <span>Total</span>
              <span>{formatPrice(order.total_amount)}</span>
            </div>
            <p className="pt-1 text-[11px] font-bold uppercase text-slate-500">
              Method: {order.payment_method === 'cod' ? 'Cash on Delivery' : order.payment_method} ({order.payment_status})
            </p>
          </div>
        </div>
      </div>

      {/* Status Timeline */}
      {order.status_logs?.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <Clock className="h-4 w-4 text-slate-500" /> Status Timeline
          </h2>
          <ul className="mt-3 space-y-2.5 text-xs">
            {order.status_logs.map((log) => (
              <li key={log.id} className="flex items-start justify-between gap-3 border-l-2 border-orange-300 pl-3">
                <div>
                  <p className="font-bold capitalize text-slate-800">{String(log.to_status).replace(/_/g, ' ')}</p>
                  {log.note && <p className="text-[11px] text-slate-500">{log.note}</p>}
                </div>
                <span className="shrink-0 text-[10px] text-slate-400">
                  {log.created_at ? new Date(log.created_at).toLocaleString() : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
