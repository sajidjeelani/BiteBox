import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  FileText,
  Send,
  Clock,
  CheckCircle2,
  MapPin,
  Phone,
  User,
  CreditCard,
  History,
} from 'lucide-react';
import api from '../../services/api';
import ThermalReceiptModal from '../../components/vendor/ThermalReceiptModal';

const STATUS_BADGE = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  preparing: 'bg-orange-50 text-orange-700 border-orange-200',
  ready_for_pickup: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  out_for_delivery: 'bg-blue-50 text-blue-700 border-blue-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function VendorOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [prepMinutes, setPrepMinutes] = useState(25);
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [notice, setNotice] = useState('');
  const [thermalOpen, setThermalOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([api.get(`/vendor/orders/${id}`), api.get('/order-statuses')])
      .then(([orderRes, statusRes]) => {
        const o = orderRes.data?.data;
        setOrder(o);
        setPrepMinutes(o?.estimated_prep_minutes || 25);
        setInvoiceNotes(o?.invoice_notes || '');
        setStatuses(statusRes.data?.data || []);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleStatusUpdate = async (nextStatus) => {
    if (!order) return;
    const res = await api.patch(`/vendor/orders/${order.id}/status`, {
      status: nextStatus,
      estimated_prep_minutes: Number(prepMinutes || 25),
    });
    setOrder(res.data?.data);
    flash(`Order updated to ${res.data?.data?.status_label}.`);
  };

  const handleCreateInvoice = async () => {
    if (!order) return;
    const res = await api.post(`/vendor/orders/${order.id}/invoice`, {
      invoice_notes: invoiceNotes,
    });
    setOrder(res.data?.data);
    flash(`Invoice ${res.data?.data?.invoice_number} saved.`);
  };

  const handleSendInvoice = async () => {
    if (!order) return;
    const res = await api.post(`/vendor/orders/${order.id}/invoice/send`);
    setOrder(res.data?.data);
    flash(res.data?.message || 'Invoice sent to customer.');
  };

  const handleOpenPdf = async () => {
    if (!order) return;
    const res = await api.get(`/vendor/orders/${order.id}/invoice/html`, {
      responseType: 'text',
    });
    const win = window.open('', '_blank', 'width=840,height=900');
    if (win) {
      win.document.open();
      win.document.write(res.data);
      win.document.close();
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">
        Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-sm font-bold text-rose-700">Order not found.</p>
        <Link
          to="/vendor/orders"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Orders Table
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/vendor/orders"
            className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-orange-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to All Orders
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-extrabold text-slate-900">
              Order #{order.order_number}
            </h1>
            <span
              className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700'
              }`}
            >
              {order.status_label}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Placed on {new Date(order.placed_at).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setThermalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4 text-orange-400" />
            Thermal Receipt
          </button>
          <button
            type="button"
            onClick={handleOpenPdf}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-4 w-4 text-slate-600" />
            Invoice PDF
          </button>
          <button
            type="button"
            onClick={handleSendInvoice}
            className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
          >
            <Send className="h-4 w-4" />
            {order.invoice_sent_at ? 'Resend Invoice' : 'Send Invoice'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left 2 Columns: Items + Status Controls */}
        <div className="space-y-5 lg:col-span-2">
          {/* Status & Prep Time Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">
              Order Status & Preparing Time
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={order.status}
                onChange={(e) => handleStatusUpdate(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 outline-none focus:border-orange-400"
              >
                {statuses.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs">
                <Clock className="h-4 w-4 text-orange-500" />
                <span className="font-semibold text-slate-600">Prep Time:</span>
                <input
                  type="number"
                  min="5"
                  max="180"
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(e.target.value)}
                  className="w-14 font-bold text-slate-900 outline-none"
                />
                <span className="text-slate-500">mins</span>
                <button
                  type="button"
                  onClick={() => handleStatusUpdate(order.status)}
                  className="rounded-lg bg-orange-500 px-3 py-1 text-[11px] font-bold text-white hover:bg-orange-600"
                >
                  Update
                </button>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">Ordered Items</h2>
            <div className="divide-y divide-slate-100 text-xs">
              {(order.items || []).map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-4 py-3">
                  <div>
                    <div className="font-extrabold text-slate-900">
                      {item.quantity}× {item.item_name}
                    </div>
                    {Array.isArray(item.selected_options) && item.selected_options.length > 0 && (
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        Options: {item.selected_options.map((o) => o.option_name || o.name).join(', ')}
                      </div>
                    )}
                    {item.special_instructions && (
                      <div className="mt-0.5 text-[11px] italic text-amber-700">
                        Note: {item.special_instructions}
                      </div>
                    )}
                    {item.unavailable_action && (
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        If unavailable: {item.unavailable_action}
                      </div>
                    )}
                  </div>
                  <div className="text-right font-bold text-slate-900 whitespace-nowrap">
                    <div>Rs. {Number(item.total_price).toLocaleString()}</div>
                    <div className="text-[10px] font-normal text-slate-400">
                      Rs. {Number(item.unit_price).toLocaleString()} each
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-semibold">Rs. {Number(order.subtotal).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Fee</span>
                <span className="font-semibold">Rs. {Number(order.delivery_fee).toLocaleString()}</span>
              </div>
              {Number(order.discount_amount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-semibold">- Rs. {Number(order.discount_amount).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <span>Grand Total</span>
                <span>Rs. {Number(order.total_amount).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Invoice Notes */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">Invoice Management</h2>
              {order.invoice_number && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                  {order.invoice_number}
                </span>
              )}
            </div>
            <textarea
              rows={2}
              value={invoiceNotes}
              onChange={(e) => setInvoiceNotes(e.target.value)}
              placeholder="Optional invoice note or thank-you message..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-orange-400"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">
                {order.invoice_sent_at
                  ? `Sent on ${new Date(order.invoice_sent_at).toLocaleString()}`
                  : 'Not sent to customer yet'}
              </span>
              <button
                type="button"
                onClick={handleCreateInvoice}
                className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
              >
                {order.invoice_number ? 'Update Invoice' : 'Create Invoice'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Customer, Payment & Status History */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs text-xs">
            <h2 className="mb-3 text-sm font-extrabold text-slate-900">Customer Details</h2>
            <div className="space-y-2.5 text-slate-700">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-slate-400" />
                <span className="font-bold text-slate-900">{order.customer_name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-slate-400" />
                <span>{order.delivery_phone}</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                <span>{order.delivery_address}</span>
              </div>
              {order.customer_notes && (
                <div className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-800">
                  <strong>Customer Note:</strong> {order.customer_notes}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs text-xs">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <CreditCard className="h-4 w-4 text-emerald-600" />
              Payment & Delivery
            </h2>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Method</span>
                <span className="font-bold uppercase text-slate-900">{order.payment_method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Status</span>
                <span className="font-bold capitalize text-emerald-700">{order.payment_status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Mode</span>
                <span className="font-bold capitalize text-slate-800">
                  {String(order.delivery_mode || 'bitebox_delivery').replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs text-xs">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <History className="h-4 w-4 text-orange-500" />
              Status Timeline
            </h2>
            <div className="space-y-3">
              {(order.status_logs || []).length === 0 ? (
                <p className="text-slate-400">No status history recorded.</p>
              ) : (
                order.status_logs.map((log, i) => (
                  <div key={i} className="border-l-2 border-orange-300 pl-3">
                    <p className="font-bold capitalize text-slate-900">
                      {log.status.replace(/_/g, ' ')}
                    </p>
                    {log.note && <p className="text-[11px] text-slate-500">{log.note}</p>}
                    <p className="text-[10px] text-slate-400">
                      {log.created_at ? new Date(log.created_at).toLocaleString() : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {thermalOpen && (
        <ThermalReceiptModal order={order} onClose={() => setThermalOpen(false)} />
      )}
    </div>
  );
}
