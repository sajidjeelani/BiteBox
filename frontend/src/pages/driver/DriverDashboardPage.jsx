import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bike,
  CheckCircle2,
  Banknote,
  Star,
  Package,
  MapPin,
  ArrowRight,
  Clock,
  Store,
  Navigation,
  Wallet,
} from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useLanguage } from '../../context/LanguageContext';

export default function DriverDashboardPage() {
  const { formatPrice } = useSettings();
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState('daily'); // 'daily' | 'monthly'
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/driver/dashboard');
      setData(res.data?.data || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const onUpdate = () => load();
    window.addEventListener('bitebox:driver-orders-updated', onUpdate);
    return () => window.removeEventListener('bitebox:driver-orders-updated', onUpdate);
  }, []);

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading dashboard...</div>;
  }

  const stats = data?.stats || {};
  const driver = data?.driver || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            {t('welcome')}, {driver.name || 'Driver'}
          </h1>
          <p className="text-xs text-slate-500">
            {driver.vehicle_type?.toUpperCase() || 'BIKE'}
            {driver.vehicle_number ? ` • ${driver.vehicle_number}` : ''} • {driver.city || 'Sukkur'}
          </p>
        </div>
        <Link
          to="/driver/orders"
          className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
        >
          <span>{t('view_active_deliveries')}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">{t('active_orders')}</span>
            <Bike className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.active_orders ?? 0}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">{t('delivered_today')}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.delivered_today ?? 0}</p>
          <p className="text-[10px] text-slate-500">{t('total')}: {stats.total_delivered ?? 0}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">{t('total_earning')}</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">
            {formatPrice(stats.total_earning ?? 0)}
          </p>
          <p className="text-[10px] text-slate-500">
            {t('today')}: {formatPrice(stats.today_earning ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">{t('cash_in_hand')}</span>
            <Banknote className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatPrice(stats.cash_in_hand ?? 0)}
          </p>
          <p className="text-[10px] text-slate-500">
            {t('cod_today')}: {formatPrice(stats.cod_collected_today ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">{t('my_rating')}</span>
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {stats.avg_rating ?? '—'}
          </p>
          <p className="text-[10px] text-slate-500">{stats.reviews_count ?? 0} reviews</p>
        </div>
      </div>

      {/* Assigned Package Card (Read-Only — Admin Assigns) */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Package className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                Assigned Package (Managed by Admin)
              </p>
              <p className="text-sm font-extrabold text-slate-900">
                {driver.package?.name || t('no_package_assigned')}
              </p>
              {driver.package && (
                <p className="text-xs text-slate-600">
                  {Number(driver.package.price) === 0
                    ? 'Free'
                    : formatPrice(driver.package.price)}{' '}
                  • {driver.package.duration_days > 0 ? `${driver.package.duration_days} days` : 'Unlimited'}
                  {driver.package.max_limit ? ` • Up to ${driver.package.max_limit} orders/day` : ' • Unlimited orders/day'}
                </p>
              )}
            </div>
          </div>
          <Link
            to="/driver/profile"
            className="text-xs font-bold text-indigo-700 hover:underline"
          >
            {t('view_details')} →
          </Link>
        </div>
      </div>

      {/* Daily / Monthly Earning Chart */}
      {(() => {
        const series = chartMode === 'monthly'
          ? (data?.earnings_chart?.monthly || [])
          : (data?.earnings_chart?.daily || []);
        const maxVal = Math.max(100, ...series.map((s) => Number(s.amount || 0)));
        const periodTotal = series.reduce((sum, s) => sum + Number(s.amount || 0), 0);
        const periodOrders = series.reduce((sum, s) => sum + Number(s.orders || 0), 0);

        return (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {t('earnings_overview')} ({chartMode === 'monthly' ? t('monthly') : t('daily')})
                </h2>
                <p className="text-xs text-slate-500">
                  Total earned from delivery fees:{' '}
                  <strong className="text-emerald-700">{formatPrice(periodTotal)}</strong>{' '}
                  • {periodOrders} delivered {periodOrders === 1 ? 'order' : 'orders'}
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setChartMode('daily')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    chartMode === 'daily'
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t('daily')} (14d)
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('monthly')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    chartMode === 'monthly'
                      ? 'bg-orange-500 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t('monthly')} (6m)
                </button>
              </div>
            </div>

            {series.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                No earnings data yet.
              </div>
            ) : (
              <div className="mt-6 flex items-end gap-2 overflow-x-auto pb-2 sm:gap-3" style={{ minHeight: '220px' }}>
                {series.map((point) => {
                  const val = Number(point.amount || 0);
                  const pct = val > 0 ? Math.max(6, Math.round((val / maxVal) * 100)) : 2;
                  return (
                    <div
                      key={point.label}
                      className="group flex min-w-[34px] flex-1 flex-col items-center gap-1.5"
                    >
                      <span
                        className={`whitespace-nowrap text-[10px] font-bold ${
                          val > 0 ? 'text-emerald-700' : 'text-slate-300'
                        }`}
                      >
                        {val > 0 ? formatPrice(val) : '0'}
                      </span>
                      <div className="flex h-36 w-full items-end justify-center rounded-xl bg-slate-50 px-1 py-1">
                        <div
                          title={`${point.label}: ${formatPrice(val)} (${point.orders} orders)`}
                          style={{ height: `${pct}%` }}
                          className={`w-full max-w-[34px] rounded-lg transition-all ${
                            val > 0
                              ? 'bg-gradient-to-t from-emerald-600 to-emerald-400 group-hover:from-orange-500 group-hover:to-amber-400'
                              : 'bg-slate-200'
                          }`}
                        />
                      </div>
                      <span className="whitespace-nowrap text-[10px] font-semibold text-slate-500">
                        {point.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
