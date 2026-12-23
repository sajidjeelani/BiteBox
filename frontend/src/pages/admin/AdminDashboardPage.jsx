import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Wallet,
  Bike,
  BadgeCheck,
  ShoppingBag,
  Users,
  Megaphone,
  ArrowRight,
} from 'lucide-react';
import api from '../../services/api';

function MiniBarChart({ data, valueKey, colorClass = 'from-orange-500 to-amber-400' }) {
  const max = Math.max(...data.map((d) => Number(d[valueKey] || 0)), 1);
  return (
    <div className="flex h-44 items-end gap-2 pt-4">
      {data.map((item) => {
        const val = Number(item[valueKey] || 0);
        const pct = Math.max(5, Math.round((val / max) * 100));
        return (
          <div key={item.label} className="group flex flex-1 flex-col items-center gap-1">
            <span className="text-[9px] font-bold text-slate-600 opacity-0 transition group-hover:opacity-100">
              {valueKey === 'revenue' ? `Rs.${Math.round(val)}` : val}
            </span>
            <div className="relative flex w-full flex-1 items-end justify-center">
              <div
                style={{ height: `${pct}%` }}
                className={`w-full max-w-[30px] rounded-t-lg bg-gradient-to-t ${colorClass}`}
                title={`${item.label}: ${val}`}
              />
            </div>
            <span className="w-full truncate text-center text-[10px] text-slate-500">
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data?.data || null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">
        Loading platform analytics...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-700">
        Could not load Super Admin dashboard.
      </div>
    );
  }

  const { kpis, charts, top_restaurants } = data;

  const cards = [
    { label: 'Total Revenue', value: `Rs. ${kpis.total_revenue.toLocaleString()}`, sub: `Month: Rs. ${kpis.month_revenue.toLocaleString()}`, icon: Wallet, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Registered Restaurants', value: kpis.total_restaurants, sub: `${kpis.open_restaurants} online right now`, icon: Store, color: 'bg-orange-50 text-orange-600', to: '/admin/restaurants' },
    { label: 'Subscribed Restaurants', value: kpis.subscribed_restaurants, sub: 'Starter & Pro active plans', icon: BadgeCheck, color: 'bg-indigo-50 text-indigo-600', to: '/admin/restaurants' },
    { label: 'Drivers (Online / Total)', value: `${kpis.online_drivers} / ${kpis.total_drivers}`, sub: 'Live delivery fleet', icon: Bike, color: 'bg-sky-50 text-sky-600', to: '/admin/drivers' },
    { label: 'Orders (Today / Total)', value: `${kpis.today_orders} / ${kpis.total_orders}`, sub: `${kpis.active_orders} active • ${kpis.today_cancelled} cancelled today`, icon: ShoppingBag, color: 'bg-amber-50 text-amber-600', to: '/admin/live-orders' },
    { label: 'Customers', value: kpis.total_customers, sub: 'Registered platform users', icon: Users, color: 'bg-slate-100 text-slate-700', to: '/admin/customers' },
    { label: 'Pending Ad Approvals', value: kpis.pending_ads, sub: 'Needs review to go live', icon: Megaphone, color: 'bg-purple-50 text-purple-600', to: '/admin/ads' },
    { label: "Today's Revenue", value: `Rs. ${kpis.today_revenue.toLocaleString()}`, sub: `${kpis.month_orders} orders this month`, icon: Wallet, color: 'bg-rose-50 text-rose-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Platform Overview</h1>
          <p className="text-xs text-slate-500">
            Live metrics for registered restaurants, revenue, subscriptions, drivers, and orders.
          </p>
        </div>
        <Link
          to="/admin/live-orders"
          className="flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
        >
          <span>Open Live Orders (Ezdash)</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, sub, icon: Icon, color, to }) => {
          const content = (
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
          );
          return to ? (
            <Link
              key={label}
              to={to}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-orange-300"
            >
              {content}
            </Link>
          ) : (
            <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              {content}
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-extrabold text-slate-900">Monthly Revenue (6 Months)</h2>
          <p className="text-[11px] text-slate-500">Gross platform revenue across all restaurants</p>
          <MiniBarChart data={charts.monthly} valueKey="revenue" colorClass="from-emerald-600 to-emerald-400" />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-extrabold text-slate-900">Daily Orders (Last 14 Days)</h2>
          <p className="text-[11px] text-slate-500">Combined order volume across Sukkur & active zones</p>
          <MiniBarChart data={charts.daily} valueKey="orders" />
        </div>
      </div>

      {/* Subscriptions & Drivers Breakdown */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-extrabold text-slate-900">Restaurant Subscriptions</h2>
          <div className="mt-4 space-y-3">
            {charts.subscriptions.map((s) => {
              const pct = Math.round((s.count / Math.max(kpis.total_restaurants, 1)) * 100);
              return (
                <div key={s.plan}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-semibold text-slate-700">{s.plan}</span>
                    <span className="font-bold text-slate-900">{s.count} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-indigo-500" />
                  </div>
                </div>
              );
            })}
          </div>
          <h2 className="mt-6 text-sm font-extrabold text-slate-900">Driver Fleet Status</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-center">
            {charts.drivers.map((d) => (
              <div key={d.label} className="rounded-xl bg-slate-50 p-3">
                <p className="text-lg font-extrabold text-slate-900">{d.count}</p>
                <p className="text-[10px] font-bold uppercase text-slate-500">{d.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Top Restaurants Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Registered Restaurants</h2>
              <p className="text-[11px] text-slate-500">Orders, revenue & subscription status</p>
            </div>
            <Link to="/admin/restaurants" className="text-xs font-bold text-orange-600 hover:underline">
              Manage / Register →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-[10px] uppercase text-slate-400">
                <tr>
                  <th className="pb-2">Restaurant</th>
                  <th className="pb-2">Plan</th>
                  <th className="pb-2 text-center">Orders</th>
                  <th className="pb-2 text-right">Revenue</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {top_restaurants.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-2.5">
                      <Link to={`/restaurants/${r.slug}`} className="font-bold text-slate-900 hover:text-orange-600">
                        {r.name}
                      </Link>
                      <div className="text-[10px] text-slate-400">{r.cuisine_type} • {r.city}</div>
                    </td>
                    <td className="py-2.5">
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                        {r.subscription_plan}
                      </span>
                    </td>
                    <td className="py-2.5 text-center font-bold text-slate-700">{r.orders_count}</td>
                    <td className="py-2.5 text-right font-extrabold text-slate-900">
                      Rs. {r.revenue.toLocaleString()}
                    </td>
                    <td className="py-2.5 text-right">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          r.is_open ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {r.is_open ? 'Online' : 'Offline'}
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
