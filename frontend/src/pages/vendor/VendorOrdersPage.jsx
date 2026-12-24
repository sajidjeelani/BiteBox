import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Eye,
  Printer,
  FileText,
  CheckCircle2,
  ArrowUpDown,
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

const ACTIVE_STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'out_for_delivery',
];

export default function VendorOrdersPage() {
  const [allOrders, setAllOrders] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [thermalOrder, setThermalOrder] = useState(null);

  const fetchOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/vendor/orders');
      setAllOrders(res.data?.data?.orders || []);
      setStatuses(res.data?.data?.statuses || []);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(false);
    const interval = setInterval(() => fetchOrders(true), 4000);
    const onUpdated = () => fetchOrders(true);
    window.addEventListener('bitebox:vendor-orders-updated', onUpdated);
    return () => {
      clearInterval(interval);
      window.removeEventListener('bitebox:vendor-orders-updated', onUpdated);
    };
  }, []);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3000);
  };

  const counts = useMemo(() => {
    const map = { all: allOrders.length, active: 0 };
    for (const s of statuses) map[s.value] = 0;
    for (const o of allOrders) {
      if (ACTIVE_STATUSES.includes(o.status)) map.active += 1;
      map[o.status] = (map[o.status] || 0) + 1;
    }
    return map;
  }, [allOrders, statuses]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(startOfToday.getTime() - 6 * 86400000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let list = allOrders.filter((o) => {
      if (filter === 'active' && !ACTIVE_STATUSES.includes(o.status)) return false;
      if (filter !== 'all' && filter !== 'active' && o.status !== filter) return false;

      if (q) {
        const hay = `${o.order_number} ${o.customer_name} ${o.delivery_phone} ${o.delivery_area || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (dateRange !== 'all') {
        const dt = new Date(o.placed_at);
        if (dateRange === 'today' && dt < startOfToday) return false;
        if (dateRange === '7d' && dt < sevenDaysAgo) return false;
        if (dateRange === 'month' && dt < startOfMonth) return false;
      }

      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.placed_at) - new Date(b.placed_at);
      if (sortBy === 'amount_desc') return b.total_amount - a.total_amount;
      if (sortBy === 'amount_asc') return a.total_amount - b.total_amount;
      return new Date(b.placed_at) - new Date(a.placed_at);
    });

    return list;
  }, [allOrders, filter, search, dateRange, sortBy]);

  const handleQuickStatus = async (order, nextStatus) => {
    try {
      const res = await api.patch(`/vendor/orders/${order.id}/status`, {
        status: nextStatus,
      });
      const updated = res.data?.data;
      setAllOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      flash(`Order ${order.order_number} updated to ${updated.status_label}.`);
    } catch (err) {
      flash(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleOpenInvoicePdf = async (order) => {
    try {
      const res = await api.get(`/vendor/orders/${order.id}/invoice/html`, {
        responseType: 'text',
      });
      const win = window.open('', '_blank', 'width=840,height=900');
      if (win) {
        win.document.open();
        win.document.write(res.data);
        win.document.close();
      }
    } catch {
      flash('Could not open invoice PDF.');
    }
  };

  const tabs = [
    { value: 'all', label: 'All Orders' },
    { value: 'active', label: 'Active' },
    ...statuses,
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Orders & Invoices</h1>
        <p className="text-xs text-slate-500">
          Dynamic table for all order statuses with live filters, thermal receipt printing, and full order view.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Status Filter Tabs with Counts */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const count = counts[tab.value] ?? 0;
          const active = filter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, phone, area..."
            className="w-full bg-transparent text-xs outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 outline-none focus:border-orange-400"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="month">This Month</option>
          </select>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent font-semibold text-slate-700 outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>
        </div>
      </div>

      {/* Dynamic Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-sm font-semibold text-slate-500">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No orders match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Order #</th>
                  <th className="px-4 py-3 font-bold">Date / Time</th>
                  <th className="px-4 py-3 font-bold">Customer & Area</th>
                  <th className="px-4 py-3 font-bold text-center">Items</th>
                  <th className="px-4 py-3 font-bold">Payment</th>
                  <th className="px-4 py-3 font-bold text-right">Total</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="transition hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <Link
                        to={`/vendor/orders/${order.id}`}
                        className="font-extrabold text-orange-600 hover:underline"
                      >
                        {order.order_number}
                      </Link>
                      {order.invoice_number && (
                        <div className="text-[10px] font-semibold text-slate-400">
                          {order.invoice_number}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      <div className="font-semibold text-slate-800">
                        {new Date(order.placed_at).toLocaleDateString()}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(order.placed_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{order.customer_name}</div>
                      <div className="text-[10px] text-slate-500">
                        {order.delivery_phone} • {order.delivery_area}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-slate-700">
                      {(order.items || []).reduce((s, i) => s + Number(i.quantity || 0), 0)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold uppercase text-slate-700">
                        {order.payment_method}
                      </span>
                      <div className="text-[10px] capitalize text-slate-400">
                        {order.payment_status}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-slate-900 whitespace-nowrap">
                      Rs. {Number(order.total_amount).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.status}
                        onChange={(e) => handleQuickStatus(order, e.target.value)}
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-bold outline-none ${
                          STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {statuses.map((s) => (
                          <option key={s.value} value={s.value} className="bg-white text-slate-800">
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/vendor/orders/${order.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                          title="View full order details"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => setThermalOrder(order)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-orange-50 hover:text-orange-600"
                          title="Thermal Receipt Print"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenInvoicePdf(order)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                          title="Invoice PDF"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Thermal Receipt Modal */}
      {thermalOrder && (
        <ThermalReceiptModal
          order={thermalOrder}
          onClose={() => setThermalOrder(null)}
        />
      )}
    </div>
  );
}
