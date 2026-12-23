import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  TrendingUp,
  Clock,
  CheckCircle2,
  Calendar,
  Wallet,
  UtensilsCrossed,
  Megaphone,
  ArrowRight,
} from 'lucide-react';
import api from '../../services/api';

function OrdersBarChart({ data }) {
  const max = Math.max(...data.map((d) => d.orders), 1);
  return (
    <div className="flex h-52 items-end gap-2 pt-4">
      {data.map((item) => {
        const pct = Math.max(4, Math.round((item.orders / max) * 100));
        return (
          <div key={item.label} className="group flex flex-1 flex-col items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-600 opacity-0 transition group-hover:opacity-100">
              {item.orders}
            </span>
            <div className="relative flex w-full flex-1 items-end justify-center">
              <div
                style={{ height: `${pct}%` }}
                className="w-full max-w-[34px] rounded-t-lg bg-gradient-to-t from-orange-500 to-amber-400 transition-all duration-300 group-hover:from-orange-600 group-hover:to-amber-500"
                title={`${item.label}: ${item.orders} orders`}
              />
            </div>
            <span className="w-full truncate text-center text-[10px] font-semibold text-slate-500">
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function EarningsAreaChart({ data }) {
  const max = Math.max(...data.map((d) => d.earnings), 1);
  const width = 600;
  const height = 170;
  const padX = 24;
  const padY = 16;

  const points = data.map((d, i) => {
    const x = padX + (data.length === 1 ? 0 : (i / (data.length - 1)) * (width - padX * 2));
    const y = height - padY - (d.earnings / max) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padY} L ${points[0].x.toFixed(1)} ${height - padY} Z`;

  return (
    <div className="pt-2">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full overflow-visible">
        <defs>
          <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#earnGrad)" />
        <path d={linePath} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p) => (
          <g key={p.label}>
            <circle cx={p.x} cy={p.y} r="4" fill="#fff" stroke="#10b981" strokeWidth="2.5">
              <title>{`${p.label}: Rs. ${Number(p.earnings).toLocaleString()}`}</title>
            </circle>
          </g>
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-2 text-[10px] font-semibold text-slate-500">
        {data.length > 0 && (
          <>
            <span>{data[0].label}</span>
            <span>{data[Math.floor(data.length / 2)].label}</span>
            <span>{data[data.length - 1].label}</span>
          </>
        )}
      </div>
    </div>
  );
}

const STATUS_BADGE = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  preparing: 'bg-orange-50 text-orange-700 border-orange-200',
  ready_for_pickup: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  out_for_delivery: 'bg-blue-50 text-blue-700 border-blue-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function VendorDashboardPage() {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState('daily');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/vendor/dashboard')
      .then((res) => setData(res.data?.data || null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">
        Loading analytics dashboard...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-700">
        Could not load dashboard metrics.
      </div>
    );
  }

  const { kpis, charts, status_breakdown, latest_orders } = data;
  const activeSeries = charts[period] || [];

  const cards = [
    { label: 'Total Earnings', value: `Rs. ${kpis.total_earnings.toLocaleString()}`, sub: `Avg Rs. ${Math.round(kpis.avg_order_value).toLocaleString()} / order`, icon: Wallet, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Monthly Earnings', value: `Rs. ${kpis.month_earnings.toLocaleString()}`, sub: `${kpis.month_orders} orders this month`, icon: Calendar, color: 'bg-blue-50 text-blue-600' },
    { label: 'Weekly Earnings', value: `Rs. ${kpis.week_earnings.toLocaleString()}`, sub: `${kpis.week_orders} orders last 7 days`, icon: TrendingUp, color: 'bg-indigo-50 text-indigo-600' },
    { label: "Today's Earnings", value: `Rs. ${kpis.today_earnings.toLocaleString()}`, sub: `${kpis.today_orders} orders today`, icon: CheckCircle2, color: 'bg-orange-50 text-orange-600' },
    { label: 'Current Active Orders', value: kpis.current_orders, sub: 'Pending, preparing & on the way', icon: Clock, color: 'bg-amber-50 text-amber-600' },
    { label: 'All-Time Orders', value: kpis.all_orders, sub: `${kpis.delivered_orders} delivered • ${kpis.cancelled_orders} cancelled`, icon: ShoppingBag, color: 'bg-slate-100 text-slate-700' },
    { label: 'Menu Food Items', value: kpis.menu_items_count, sub: 'Manage sizes, add-ons & stock', icon: UtensilsCrossed, color: 'bg-rose-50 text-rose-600' },
    { label: 'Pending Ad Approvals', value: kpis.pending_ads_count, sub: 'Awaiting Super Admin review', icon: Megaphone, color: 'bg-purple-50 text-purple-600' },
  ];

  const totalForBar = Math.max(kpis.all_orders, 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Dashboard Overview</h1>
          <p className="text-xs text-slate-500">
            Track daily, weekly, and monthly orders, earnings, and live kitchen status.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {[
            { id: 'daily', label: 'Daily (14d)' },
            { id: 'weekly', label: 'Weekly (8w)' },
            { id: 'monthly', label: 'Monthly (6m)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                period === tab.id
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {label}
                </p>
                <p className="mt-1.5 text-xl font-extrabold text-slate-900">{value}</p>
                <p className="mt-1 text-[11px] text-slate-500">{sub}</p>
              </div>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-5 w-5" />
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Order Count</h2>
              <p className="text-[11px] text-slate-500">
                {period === 'daily'
                  ? 'Last 14 days'
                  : period === 'weekly'
                  ? 'Last 8 weeks'
                  : 'Last 6 months'}
              </p>
            </div>
            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-600">
              {activeSeries.reduce((s, x) => s + x.orders, 0)} Orders
            </span>
          </div>
          <OrdersBarChart data={activeSeries} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Earnings Trend</h2>
              <p className="text-[11px] text-slate-500">Gross revenue excluding cancelled orders</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              Rs. {activeSeries.reduce((s, x) => s + x.earnings, 0).toLocaleString()}
            </span>
          </div>
          <EarningsAreaChart data={activeSeries} />
        </div>
      </div>

      {/* Status Breakdown + Recent Orders */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-extrabold text-slate-900">Order Status Breakdown</h2>
          <p className="mb-4 text-[11px] text-slate-500">Shared statuses across Vendor & Super Admin</p>
          <div className="space-y-3">
            {status_breakdown.map((row) => {
              const pct = Math.round((row.count / totalForBar) * 100);
              return (
                <div key={row.status}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{row.label}</span>
                    <span className="font-bold text-slate-900">
                      {row.count} <span className="text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-orange-500 transition-all"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Recent Orders</h2>
              <p className="text-[11px] text-slate-500">Latest incoming and completed orders</p>
            </div>
            <Link
              to="/vendor/orders"
              className="flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700"
            >
              <span>Manage All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="pb-2 font-bold">Order</th>
                  <th className="pb-2 font-bold">Customer</th>
                  <th className="pb-2 font-bold">Items</th>
                  <th className="pb-2 font-bold">Amount</th>
                  <th className="pb-2 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {latest_orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="py-2.5 font-bold text-slate-900">{o.order_number}</td>
                    <td className="py-2.5">
                      <p className="font-semibold text-slate-800">{o.customer_name}</p>
                      <p className="text-[10px] text-slate-400">{o.area}</p>
                    </td>
                    <td className="py-2.5 font-semibold text-slate-600">{o.items_count}</td>
                    <td className="py-2.5 font-bold text-slate-900">
                      Rs. {o.total_amount.toLocaleString()}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                          STATUS_BADGE[o.status] || 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {o.status_label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
