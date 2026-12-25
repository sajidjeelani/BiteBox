import { X, Store, User, MapPin, Phone, Bike, ReceiptText, ExternalLink, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { useLanguage } from '../context/LanguageContext';

export default function OrderQuickViewModal({ order, onClose, detailUrl, hideCustomerPhone = false }) {
  const { formatPrice } = useSettings();
  const { t, isRomanUrdu } = useLanguage();

  if (!order) return null;

  const items = order.items || [];
  const subtotal = Number(order.subtotal ?? order.items_subtotal ?? 0);
  const deliveryFee = Number(order.delivery_fee ?? 0);
  const discount = Number(order.discount_amount ?? order.discount ?? 0);
  const total = Number(order.total_amount ?? subtotal + deliveryFee - discount);

  const computedSubtotal =
    subtotal > 0
      ? subtotal
      : items.reduce(
          (sum, it) => sum + Number(it.total_price ?? Number(it.unit_price || 0) * Number(it.quantity || 1)),
          0
        );

  const customerName = order.customer_name || order.customer?.name || order.user?.name || 'Customer';
  const customerPhone = order.customer_phone || order.customer?.phone || order.address?.phone || order.user?.phone || '';
  const deliveryAddr =
    order.delivery_address ||
    [order.address?.street_address, order.address?.area, order.address?.landmark].filter(Boolean).join(', ') ||
    '';

  const restaurantName = order.restaurant?.name || order.restaurant_name || '';
  const restaurantAddr = order.restaurant?.primary_branch?.address || order.restaurant?.address || '';
  const driverName = order.driver?.name || order.driver_name || '';

  const placedTime = order.placed_at || order.created_at
    ? new Date(order.placed_at || order.created_at).toLocaleString()
    : '';

  const driverStatusText =
    order.driver_status === 'at_restaurant'
      ? t('driver_waiting_msg')
      : order.driver_status === 'leaving_restaurant'
      ? t('order_picked_up_msg')
      : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500 text-white shadow-xs">
                <ReceiptText className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-extrabold text-slate-900">
                #{order.order_number || order.id}
              </h2>
              {order.status && (
                <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  {String(order.status).replaceAll('_', ' ')}
                </span>
              )}
              {order.payment_method && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                  {order.payment_method}
                </span>
              )}
            </div>
            {placedTime && (
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="h-3 w-3" />
                {placedTime}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs">
          {driverStatusText && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 font-semibold text-amber-800">
              <span className="inline-flex h-2 w-2 shrink-0 animate-pulse rounded-full bg-amber-500" />
              <span>{driverStatusText}</span>
            </div>
          )}

          {/* Parties Grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            {restaurantName && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-orange-600">
                  <Store className="h-3.5 w-3.5" />
                  Restaurant
                </p>
                <p className="mt-1 text-xs font-extrabold text-slate-900">{restaurantName}</p>
                {restaurantAddr && (
                  <p className="mt-0.5 text-[11px] text-slate-500">{restaurantAddr}</p>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-600">
                <User className="h-3.5 w-3.5" />
                {isRomanUrdu ? 'Gahak (Customer)' : 'Customer'}
              </p>
              <p className="mt-1 text-xs font-extrabold text-slate-900">{customerName}</p>
              {!hideCustomerPhone && customerPhone && (
                <a
                  href={`tel:${customerPhone}`}
                  className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline"
                >
                  <Phone className="h-3 w-3" />
                  {customerPhone}
                </a>
              )}
              {deliveryAddr && (
                <p className="mt-1 flex items-start gap-1 text-[11px] text-slate-500">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                  <span>{deliveryAddr}</span>
                </p>
              )}
            </div>
          </div>

          {driverName && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2 font-semibold text-emerald-800">
              <Bike className="h-4 w-4 text-emerald-600" />
              <span>
                {isRomanUrdu ? 'Rider:' : 'Assigned Driver:'} <strong>{driverName}</strong>
              </span>
            </div>
          )}

          {/* Items Table */}
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {isRomanUrdu ? 'Order ki Cheezein' : 'Order Items'} ({items.length})
            </p>
            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-slate-400">
                {isRomanUrdu ? 'Items ki tafseel mojood nahi hai.' : 'No item details available.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                {items.map((it, idx) => {
                  const qty = Number(it.quantity || 1);
                  const linePrice = Number(it.total_price ?? Number(it.unit_price || 0) * qty);
                  const opts = Array.isArray(it.selected_options)
                    ? it.selected_options.map((o) => (typeof o === 'string' ? o : o.name)).filter(Boolean)
                    : [];
                  return (
                    <div key={it.id || idx} className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900">
                          <span className="mr-1.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-orange-50 px-1 text-[11px] font-extrabold text-orange-600">
                            {qty}x
                          </span>
                          {it.item_name || it.name || 'Item'}
                        </p>
                        {opts.length > 0 && (
                          <p className="mt-0.5 pl-6 text-[11px] text-slate-500">
                            {opts.join(', ')}
                          </p>
                        )}
                        {it.special_instructions && (
                          <p className="mt-0.5 pl-6 text-[11px] italic text-amber-700">
                            {t('note_label')} {it.special_instructions}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 font-bold text-slate-900">
                        {formatPrice(linePrice)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notes */}
          {order.customer_notes && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
              <strong className="text-slate-900">
                {isRomanUrdu ? 'Order Hidayat:' : 'Order Notes:'}
              </strong>{' '}
              {order.customer_notes}
            </div>
          )}

          {/* Amount Breakdown */}
          <div className="space-y-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex justify-between text-slate-600">
              <span>{t('subtotal')}</span>
              <span className="font-semibold text-slate-800">{formatPrice(computedSubtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{t('delivery_fee')}</span>
              <span className="font-semibold text-slate-800">{formatPrice(deliveryFee)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{t('discount')}</span>
                <span className="font-semibold">-{formatPrice(discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
              <span>{t('total')}</span>
              <span className="text-orange-600">{formatPrice(total)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-white px-5 py-3.5">
          {detailUrl && (
            <Link
              to={detailUrl}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t('view_details')}
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
