import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Trash2,
  CheckCircle2,
  User,
  Phone,
  Mail,
  MapPin,
  Store,
  Bike,
  History,
} from 'lucide-react';
import api from '../../services/api';
import ThermalReceiptModal from '../../components/vendor/ThermalReceiptModal';

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [thermalOpen, setThermalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemQty, setNewItemQty] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/orders/${id}`);
      setPayload(res.data?.data || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  if (loading) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Loading order...</div>;
  }

  const order = payload?.order;
  if (!order) {
    return <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-bold text-rose-700">Order not found.</div>;
  }

  const handleStatus = async (status) => {
    const res = await api.patch(`/admin/orders/${order.id}/status`, { status });
    setPayload(res.data?.data);
    flash('Status updated.');
  };

  const handleDriver = async (riderId) => {
    const res = await api.patch(`/admin/orders/${order.id}/assign-driver`, {
      rider_id: riderId ? Number(riderId) : null,
    });
    setPayload(res.data?.data);
    flash('Driver updated.');
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    const res = await api.post(`/admin/orders/${order.id}/items`, {
      item_name: newItemName,
      unit_price: Number(newItemPrice || 0),
      quantity: Number(newItemQty || 1),
    });
    setPayload(res.data?.data);
    setNewItemName('');
    setNewItemPrice('');
    setNewItemQty(1);
    flash('Item added.');
  };

  const handleRemoveItem = async (itemId) => {
    const res = await api.delete(`/admin/orders/${order.id}/items/${itemId}`);
    setPayload(res.data?.data);
    flash('Item removed.');
  };

  const thermalOrder = {
    ...order,
    customer_name: order.customer?.name,
    delivery_phone: order.customer?.phone,
    restaurant_info: order.restaurant,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/live-orders" className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-orange-600">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Live Orders
          </Link>
          <h1 className="text-xl font-extrabold text-slate-900">Order #{order.order_number}</h1>
          <p className="text-xs text-slate-500">
            Placed: {new Date(order.placed_at).toLocaleString()} • Invoice: {order.invoice_number || 'Not generated'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setThermalOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
        >
          <Printer className="h-4 w-4 text-orange-400" />
          Thermal Receipt
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs text-xs">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">Order Status</label>
              <select
                value={order.status}
                onChange={(e) => handleStatus(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold outline-none"
              >
                {(payload.statuses || []).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">Assigned Driver</label>
              <select
                value={order.driver?.id || ''}
                onChange={(e) => handleDriver(e.target.value)}
                className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 font-bold text-sky-800 outline-none"
              >
                <option value="">Unassigned</option>
                {(payload.drivers || []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} {d.is_online ? '(Online)' : '(Offline)'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs text-xs">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">Order Items</h2>
            <div className="divide-y divide-slate-100">
              {(order.items || []).map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <span className="font-bold text-slate-900">{item.quantity}× {item.item_name}</span>
                    <div className="text-[11px] text-slate-400">Rs. {Number(item.unit_price).toLocaleString()} each</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold">Rs. {Number(item.total_price).toLocaleString()}</span>
                    <button type="button" onClick={() => handleRemoveItem(item.id)} className="text-rose-500 hover:text-rose-700">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddItem} className="mt-4 grid grid-cols-12 gap-2 border-t border-slate-100 pt-4">
              <input required value={newItemName} onChange={(e) => setNewItemName(e.target.value)} placeholder="Add item name..." className="col-span-6 rounded-xl border border-slate-200 px-3 py-2" />
              <input required type="number" min="0" value={newItemPrice} onChange={(e) => setNewItemPrice(e.target.value)} placeholder="Price" className="col-span-3 rounded-xl border border-slate-200 px-2 py-2" />
              <input type="number" min="1" value={newItemQty} onChange={(e) => setNewItemQty(e.target.value)} className="col-span-1 rounded-xl border border-slate-200 px-1 py-2 text-center" />
              <button type="submit" className="col-span-2 rounded-xl bg-orange-500 font-bold text-white">+ Add</button>
            </form>

            <div className="mt-4 space-y-1 border-t border-slate-200 pt-3">
              <div className="flex justify-between"><span>Subtotal</span><span className="font-bold">Rs. {order.subtotal.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Delivery Fee</span><span className="font-bold">Rs. {order.delivery_fee.toLocaleString()}</span></div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1"><span>Total</span><span>Rs. {order.total_amount.toLocaleString()}</span></div>
            </div>
          </div>
        </div>

        <div className="space-y-5 text-xs">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
            <h2 className="text-sm font-extrabold text-slate-900">Customer Contact</h2>
            <p className="flex items-center gap-2 font-bold"><User className="h-4 w-4 text-slate-400" /> {order.customer?.name}</p>
            <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-emerald-600" /> {order.customer?.phone}</p>
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-blue-600" /> {order.customer?.email}</p>
            <p className="flex items-start gap-2"><MapPin className="h-4 w-4 shrink-0 text-rose-500" /> {order.delivery_address}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-1.5">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Store className="h-4 w-4 text-orange-500" /> Restaurant</h2>
            <p className="font-bold text-slate-900">{order.restaurant?.name}</p>
            <p className="text-slate-500">{order.restaurant?.phone} • {order.restaurant?.area}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-1.5">
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Bike className="h-4 w-4 text-sky-600" /> Driver</h2>
            <p className="font-bold text-slate-900">{order.driver?.name || 'Unassigned'}</p>
            {order.driver?.phone && <p className="text-slate-500">{order.driver.phone}</p>}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><History className="h-4 w-4 text-orange-500" /> Timeline</h2>
            <div className="space-y-2">
              {(order.status_logs || []).map((l, i) => (
                <div key={i} className="border-l-2 border-orange-300 pl-2.5">
                  <p className="font-bold capitalize">{l.status.replace(/_/g, ' ')}</p>
                  <p className="text-[10px] text-slate-500">{l.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {thermalOpen && <ThermalReceiptModal order={thermalOrder} onClose={() => setThermalOpen(false)} />}
    </div>
  );
}
