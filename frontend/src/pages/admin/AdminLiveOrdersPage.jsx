import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Plus,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Power,
  Bike,
  ShieldCheck,
  Star,
  ChevronDown,
  Check,
} from 'lucide-react';
import api from '../../services/api';
import OrderQuickViewModal from '../../components/OrderQuickViewModal';

function DriverPicker({ order, onlineDrivers, onAssign }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 224 });
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  const updatePosition = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const menuWidth = Math.max(224, rect.width);
    const spaceBelow = window.innerHeight - rect.bottom;
    const estHeight = Math.min(260, 88 + Math.max(1, onlineDrivers.length) * 38);
    const top = spaceBelow < estHeight && rect.top > estHeight
      ? rect.top - estHeight - 6
      : rect.bottom + 6;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - menuWidth - 8);
    setCoords({ top, left, width: menuWidth });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onDocClick = (e) => {
      if (
        btnRef.current &&
        !btnRef.current.contains(e.target) &&
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const onScrollOrResize = () => setOpen(false);
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, onlineDrivers.length]);

  const currentDriver = order.driver;
  const isLocked = order.status === 'delivered';
  const isCurrentOnline = currentDriver
    ? onlineDrivers.some((d) => d.id === currentDriver.id)
    : false;

  if (isLocked) {
    return (
      <div
        title="Driver cannot be changed for delivered orders"
        className="inline-flex min-w-[155px] cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-500"
      >
        {currentDriver ? (
          <span className="h-2 w-2 shrink-0 rounded-full bg-slate-400" />
        ) : (
          <Bike className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        )}
        <span className="truncate">{currentDriver?.name || 'Unassigned'}</span>
      </div>
    );
  }

  return (
    <div className="relative inline-block min-w-[155px]">
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          if (!open) updatePosition();
          setOpen((v) => !v);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
          currentDriver
            ? 'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100/80'
            : 'border-slate-200 bg-white text-slate-500 hover:border-sky-300 hover:text-slate-700'
        }`}
      >
        <span className="flex items-center gap-1.5 truncate">
          {currentDriver ? (
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                isCurrentOnline ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
          ) : (
            <Bike className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          )}
          <span className="truncate">{currentDriver?.name || 'Unassigned'}</span>
        </span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              zIndex: 9999,
            }}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-2xl"
          >
            <div className="border-b border-slate-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Online Drivers ({onlineDrivers.length})
            </div>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onAssign('');
              }}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold transition hover:bg-slate-50 ${
                !currentDriver ? 'bg-slate-50 text-slate-900' : 'text-slate-500'
              }`}
            >
              <span>Unassigned</span>
              {!currentDriver && <Check className="h-3.5 w-3.5 text-sky-600" />}
            </button>

            {onlineDrivers.length === 0 ? (
              <div className="px-3 py-2.5 text-[11px] font-medium text-slate-400">
                No drivers online right now.
              </div>
            ) : (
              <div className="max-h-52 overflow-y-auto">
                {onlineDrivers.map((d) => {
                  const selected = currentDriver?.id === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onAssign(d.id);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition hover:bg-sky-50 ${
                        selected ? 'bg-sky-50/80 font-extrabold text-sky-900' : 'font-semibold text-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                        <span className="truncate">{d.name}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {d.active_orders_count ?? 0}
                        </span>
                        {selected && <Check className="h-3.5 w-3.5 text-sky-600" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  ordered: 'bg-violet-100 text-violet-800',
  confirmed: 'bg-sky-100 text-sky-800',
  preparing: 'bg-orange-100 text-orange-800',
  ready_for_pickup: 'bg-indigo-100 text-indigo-800',
  out_for_delivery: 'bg-blue-100 text-blue-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

function fmtTime(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function AdminLiveOrdersPage() {
  const { setStoreStatus } = useOutletContext();
  const [searchParams] = useSearchParams();
  const [scope, setScope] = useState(searchParams.get('scope') || 'today');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [closeReason, setCloseReason] = useState('');
  const [accepting, setAccepting] = useState(true);
  const [notice, setNotice] = useState('');

  // Popups
  const [contactOrder, setContactOrder] = useState(null); // Customer details popup
  const [editOrder, setEditOrder] = useState(null); // Blue + icon edit items/notes popup
  const [quickViewOrder, setQuickViewOrder] = useState(null); // Order # quick-view popup
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemQty, setNewItemQty] = useState(1);
  const [orderNotesDraft, setOrderNotesDraft] = useState('');

  const loadOrders = async (nextScope = scope, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/admin/live-orders', { params: { scope: nextScope } });
      const d = res.data?.data;
      setData(d);
      // Only hydrate the Open/Closed controls on initial load so background polling never wipes what the admin is typing
      if (!silent) {
        setAccepting(Boolean(d?.store_status?.accepting_orders ?? true));
        setCloseReason(d?.store_status?.close_reason || '');
      }
      if (d?.store_status) setStoreStatus(d.store_status);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const urlScope = searchParams.get('scope') || 'today';
    if (urlScope !== scope) setScope(urlScope);
  }, [searchParams]);

  useEffect(() => {
    loadOrders(scope, false);
    const interval = setInterval(() => loadOrders(scope, true), 4000);
    const onNewOrder = () => loadOrders(scope, true);
    window.addEventListener('bitebox:admin-orders-updated', onNewOrder);
    return () => {
      clearInterval(interval);
      window.removeEventListener('bitebox:admin-orders-updated', onNewOrder);
    };
  }, [scope]);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleToggleStoreOrders = async () => {
    const next = !accepting;
    const res = await api.put('/admin/settings/orders-status', {
      accepting_orders: next,
      close_reason: closeReason,
    });
    const updated = res.data?.data;
    setAccepting(updated.accepting_orders);
    setStoreStatus(updated);
    flash(res.data?.message || 'Store order status updated.');
  };

  const handleStatusChange = async (orderId, status) => {
    await api.patch(`/admin/orders/${orderId}/status`, { status });
    flash('Order status updated.');
    loadOrders(scope);
  };

  const handleAssignDriver = async (orderId, riderId) => {
    await api.patch(`/admin/orders/${orderId}/assign-driver`, {
      rider_id: riderId ? Number(riderId) : null,
    });
    flash('Driver assigned.');
    loadOrders(scope);
  };

  const openEditPopup = async (order) => {
    const res = await api.get(`/admin/orders/${order.id}`);
    const full = res.data?.data?.order;
    setEditOrder(full);
    setOrderNotesDraft(full?.customer_notes || '');
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!editOrder || !newItemName.trim()) return;
    const res = await api.post(`/admin/orders/${editOrder.id}/items`, {
      item_name: newItemName.trim(),
      unit_price: Number(newItemPrice || 0),
      quantity: Number(newItemQty || 1),
    });
    setEditOrder(res.data?.data?.order);
    setNewItemName('');
    setNewItemPrice('');
    setNewItemQty(1);
    loadOrders(scope);
    flash('Item added to order.');
  };

  const handleDeleteItem = async (itemId) => {
    if (!editOrder) return;
    const res = await api.delete(`/admin/orders/${editOrder.id}/items/${itemId}`);
    setEditOrder(res.data?.data?.order);
    loadOrders(scope);
    flash('Item removed from order.');
  };

  const handleSaveNotes = async () => {
    if (!editOrder) return;
    const res = await api.patch(`/admin/orders/${editOrder.id}/notes`, {
      customer_notes: orderNotesDraft,
    });
    setEditOrder(res.data?.data?.order);
    loadOrders(scope);
    flash('Order notes saved.');
  };

  const onlineDrivers = (data?.drivers || []).filter((d) => d.is_online);

  return (
    <div className="space-y-4">
      {scope !== 'all' && (
        <>
          {/* Top Bar: System Status + Global Open/Close Orders with Reason */}
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <div className="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span>BiteBox Live Dispatch Running Smoothly</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
              <input
                value={closeReason}
                onChange={(e) => setCloseReason(e.target.value)}
                placeholder="Close reason (shown on storefront banner)..."
                className="min-w-[180px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-orange-400"
              />
              <button
                type="button"
                onClick={handleToggleStoreOrders}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold text-white transition ${
                  accepting ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                <span>{accepting ? 'OPEN' : 'CLOSED'}</span>
              </button>
            </div>
          </div>
        </>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {scope !== 'all' && (
        <>
          {/* Summary Line: Dec 23 – 850 Total – Today 23 – Cancelled 1 */}
          <div className="text-lg font-extrabold tracking-tight text-indigo-800">
            {data?.summary_line || 'Loading live order summary...'}
          </div>

          {/* Online Drivers Strip above Orders Table */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="mr-2 flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Bike className="h-4 w-4 text-sky-600" />
              <span>Online Drivers ({onlineDrivers.length}):</span>
            </div>
            {onlineDrivers.length === 0 ? (
              <span className="text-xs text-slate-400">No drivers currently online</span>
            ) : (
              onlineDrivers.map((d) => (
                <span
                  key={d.id}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs"
                >
                  <span>{d.name}</span>
                  <span className="rounded-md bg-white/25 px-1.5 py-0.5 text-[10px]">
                    {d.active_orders_count}
                  </span>
                </span>
              ))
            )}
          </div>
        </>
      )}

      {/* Live Orders Dispatch Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm font-semibold text-slate-500">
            Loading live orders...
          </div>
        ) : (data?.orders || []).length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No active orders right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-3 font-bold">Status</th>
                  <th className="px-3 py-3 font-bold">Pickup Time</th>
                  <th className="px-3 py-3 font-bold">Order #</th>
                  <th className="px-3 py-3 font-bold">Driver</th>
                  <th className="px-3 py-3 font-bold">Customer</th>
                  <th className="px-3 py-3 font-bold">Restaurant Name</th>
                  <th className="px-3 py-3 font-bold">Closes</th>
                  <th className="px-3 py-3 font-bold">Arrived</th>
                  <th className="px-3 py-3 font-bold">Finished</th>
                  <th className="px-3 py-3 font-bold">Total Time</th>
                  <th className="px-3 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80">
                    <td className="px-3 py-3">
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                        className={`rounded-lg px-2 py-1 text-[10px] font-bold outline-none ${
                          STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {(data.statuses || []).map((s) => (
                          <option key={s.value} value={s.value} className="bg-white text-slate-800">
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                      {fmtTime(order.pickup_time)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setQuickViewOrder(order)}
                        className="font-extrabold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {order.order_number}
                      </button>
                    </td>
                    <td className="px-3 py-3">
                      <DriverPicker
                        order={order}
                        onlineDrivers={onlineDrivers}
                        onAssign={(driverId) => handleAssignDriver(order.id, driverId)}
                      />
                      {order.driver_status_label && (
                        <div className="mt-1">
                          <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                            Driver: {order.driver_status_label}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setContactOrder(order)}
                          className="rounded p-1 text-rose-500 hover:bg-rose-50"
                          title="Location Pin & Score"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setContactOrder(order)}
                          className="rounded p-1 text-emerald-600 hover:bg-emerald-50"
                          title="Phone Info"
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setContactOrder(order)}
                          className="rounded p-1 text-green-600 hover:bg-green-50"
                          title="WhatsApp"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setContactOrder(order)}
                          className="rounded p-1 text-blue-600 hover:bg-blue-50"
                          title="Email"
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setContactOrder(order)}
                          className="ml-1 font-bold text-slate-800 hover:text-indigo-600"
                        >
                          {order.customer?.name}
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <Link
                        to={`/restaurants/${order.restaurant?.slug}`}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        {order.restaurant?.name}
                      </Link>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                      {order.restaurant?.closes_at || '23:30'}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                      {fmtTime(order.placed_at)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                      {fmtTime(order.delivered_at)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap font-bold text-slate-800">
                      {order.total_minutes ? `${order.total_minutes} min` : '-'}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Blue + button: quick edit items & notes popup */}
                        <button
                          type="button"
                          onClick={() => openEditPopup(order)}
                          className="rounded-lg bg-blue-500 p-1.5 text-white hover:bg-blue-600"
                          title="Add/Remove Items & Notes"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        {/* Green Pencil button: full Order Detail Page */}
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="rounded-lg bg-emerald-500 p-1.5 text-white hover:bg-emerald-600"
                          title="Full Order Details & Invoice"
                        >
                          <Pencil className="h-3.5 w-3.5" />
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

      {/* Customer Verification / Location / Score Popup */}
      {contactOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {contactOrder.customer?.name}
                </h3>
                <p className="text-[11px] text-slate-500">Order #{contactOrder.order_number}</p>
              </div>
              <button
                type="button"
                onClick={() => setContactOrder(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-amber-50 p-3">
                <span className="flex items-center gap-1.5 font-bold text-amber-800">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                  Client Score
                </span>
                <span className="text-sm font-black text-amber-900">
                  {Number(contactOrder.customer?.client_score || 5).toFixed(1)} / 5.0 ({contactOrder.customer?.total_orders} orders)
                </span>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    {contactOrder.customer?.phone}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      contactOrder.customer?.phone_verified
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {contactOrder.customer?.phone_verified ? 'Verified' : 'Unverified'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <Mail className="h-3.5 w-3.5 text-blue-600" />
                    {contactOrder.customer?.email || 'No email'}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      contactOrder.customer?.email_verified
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {contactOrder.customer?.email_verified ? 'Verified' : 'Unverified'}
                  </span>
                </div>

                <div className="pt-1 border-t border-slate-100">
                  <div className="flex items-start gap-1.5 text-slate-700">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                    <span>{contactOrder.delivery_address}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <a
                  href={`tel:${contactOrder.customer?.phone}`}
                  className="flex-1 rounded-xl bg-emerald-600 py-2 text-center font-bold text-white hover:bg-emerald-700"
                >
                  Call Customer
                </a>
                <a
                  href={`https://wa.me/${String(contactOrder.customer?.phone || '').replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 rounded-xl bg-green-600 py-2 text-center font-bold text-white hover:bg-green-700"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Blue + Icon Popup: Add / Delete Order Items & Notes */}
      {editOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Edit Order #{editOrder.order_number}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Add/remove items & update notes • Total: Rs. {Number(editOrder.total_amount).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOrder(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {(editOrder.items || []).map((item) => (
                  <div key={item.id} className="flex items-center justify-between px-3 py-2.5">
                    <div>
                      <span className="font-bold text-slate-900">
                        {item.quantity}× {item.item_name}
                      </span>
                      <span className="ml-2 text-[11px] text-slate-500">
                        Rs. {Number(item.total_price).toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                      title="Delete item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddItem} className="grid grid-cols-12 gap-2">
                <input
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Item name..."
                  className="col-span-6 rounded-xl border border-slate-200 px-3 py-2 outline-none"
                />
                <input
                  required
                  type="number"
                  min="0"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  placeholder="Price"
                  className="col-span-3 rounded-xl border border-slate-200 px-2 py-2 outline-none"
                />
                <input
                  type="number"
                  min="1"
                  value={newItemQty}
                  onChange={(e) => setNewItemQty(e.target.value)}
                  className="col-span-1 rounded-xl border border-slate-200 px-1 py-2 text-center outline-none"
                />
                <button
                  type="submit"
                  className="col-span-2 rounded-xl bg-blue-600 font-bold text-white hover:bg-blue-700"
                >
                  Add
                </button>
              </form>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Order Notes</label>
                <textarea
                  rows={2}
                  value={orderNotesDraft}
                  onChange={(e) => setOrderNotesDraft(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5 outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="mt-2 rounded-xl bg-slate-900 px-4 py-1.5 font-bold text-white hover:bg-slate-800"
                >
                  Save Notes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <OrderQuickViewModal
        order={quickViewOrder}
        onClose={() => setQuickViewOrder(null)}
        detailUrl={quickViewOrder ? `/admin/orders/${quickViewOrder.id}` : undefined}
      />
    </div>
  );
}
