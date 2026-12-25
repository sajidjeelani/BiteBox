import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Phone,
  CheckCircle2,
  Bike,
  Store,
  ChevronRight,
} from 'lucide-react';
import api from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useLanguage } from '../../context/LanguageContext';
import OrderQuickViewModal from '../../components/OrderQuickViewModal';

const TABS = [
  { key: 'active', labelKey: 'active' },
  { key: 'history', labelKey: 'history' },
  { key: 'delivered', labelKey: 'delivered' },
  { key: 'cancelled', labelKey: 'cancelled' },
];

export default function DriverOrdersPage() {
  const { formatPrice } = useSettings();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const scope = searchParams.get('scope') || 'active';

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [quickViewOrder, setQuickViewOrder] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/driver/orders', { params: { scope } });
      setOrders(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const onUpdate = () => load();
    window.addEventListener('bitebox:driver-orders-updated', onUpdate);
    return () => window.removeEventListener('bitebox:driver-orders-updated', onUpdate);
  }, [scope]);

  const handleStatus = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await api.patch(`/driver/orders/${orderId}/status`, { status: nextStatus });
      setNotice(res.data?.message || 'Order updated.');
      setTimeout(() => setNotice(''), 3500);
      load();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            {['history', 'delivered', 'cancelled'].includes(scope) ? t('order_history') : t('active_deliveries')}
          </h1>
          <p className="text-xs text-slate-500">
            Only orders assigned to your driver account appear here.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSearchParams({ scope: tab.key })}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                scope === tab.key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          {t('loading')}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm font-semibold text-slate-500">
          {t('no_active_orders')}
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const isActive = !['delivered', 'cancelled'].includes(o.status);

            return (
              <div
                key={o.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-orange-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <button
                    type="button"
                    onClick={() => setQuickViewOrder(o)}
                    className="flex items-center gap-2 text-sm font-extrabold text-slate-900 hover:text-orange-600 cursor-pointer"
                  >
                    <span>{o.order_number}</span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                  <div className="flex items-center gap-2">
                    {o.driver_status_label && isActive && (
                      <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-sky-700">
                        Driver: {o.driver_status_label}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        o.status === 'delivered'
                          ? 'bg-emerald-100 text-emerald-700'
                          : o.status === 'cancelled'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {o.status_label}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900">
                      {formatPrice(o.total_amount)}
                    </span>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
                      <Store className="h-3.5 w-3.5 text-orange-500" /> Pickup
                    </p>
                    <p className="mt-1 font-extrabold text-slate-900">{o.restaurant?.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {o.restaurant?.address || o.restaurant?.area || 'Main branch'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" /> Dropoff
                    </p>
                    <p className="mt-1 font-extrabold text-slate-900">{o.customer?.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {o.customer?.address}
                      {o.customer?.area ? `, ${o.customer.area}` : ''}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isActive && o.customer?.phone && (
                      <a
                        href={`tel:${o.customer.phone}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Phone className="h-3 w-3" /> Call Customer
                      </a>
                    )}
                    <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-600">
                      {o.payment_method === 'cod' ? 'COD' : 'Paid'}
                    </span>
                  </div>

                  {isActive && (
                    <div className="flex flex-wrap items-center gap-2">
                      {!o.driver_status && (
                        <button
                          type="button"
                          disabled={updatingId === o.id}
                          onClick={() => handleStatus(o.id, 'at_restaurant')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600 disabled:opacity-60"
                        >
                          <Store className="h-3.5 w-3.5" />
                          At Restaurant
                        </button>
                      )}
                      {o.driver_status === 'at_restaurant' && (
                        <button
                          type="button"
                          disabled={updatingId === o.id}
                          onClick={() => handleStatus(o.id, 'leaving_restaurant')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
                        >
                          <Bike className="h-3.5 w-3.5" />
                          Leaving Restaurant
                        </button>
                      )}
                      {o.driver_status === 'leaving_restaurant' && (
                        <button
                          type="button"
                          disabled={updatingId === o.id}
                          onClick={() => handleStatus(o.id, 'delivered')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Delivered
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <OrderQuickViewModal
        order={quickViewOrder}
        onClose={() => setQuickViewOrder(null)}
        detailUrl={quickViewOrder ? `/driver/orders/${quickViewOrder.id}` : undefined}
        hideCustomerPhone={quickViewOrder ? ['delivered', 'cancelled'].includes(quickViewOrder.status) : false}
      />
    </div>
  );
}
