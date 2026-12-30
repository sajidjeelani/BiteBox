import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Banknote, LocateFixed, CheckCircle2, ArrowLeft, QrCode, Building2, Wallet, Copy, Check, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { UNAVAILABLE_ACTION_LABELS } from '../components/ItemCustomizationModal';

function DirectPaymentCard({ title, subtitle, details, selectedMethod, onSelectMethod, onZoomQr }) {
  const [copiedKey, setCopiedKey] = useState('');

  if (!details) return null;

  const copyText = (key, text) => {
    if (!text || !navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    });
  };

  const methods = [
    details.easypaisa_enabled && {
      key: 'easypaisa',
      label: 'Easypaisa',
      color: 'emerald',
      icon: Wallet,
      title: details.easypaisa_account_title,
      number: details.easypaisa_number,
      qr: details.easypaisa_qr_url,
    },
    details.jazzcash_enabled && {
      key: 'jazzcash',
      label: 'JazzCash',
      color: 'rose',
      icon: Wallet,
      title: details.jazzcash_account_title,
      number: details.jazzcash_number,
      qr: details.jazzcash_qr_url,
    },
    details.bank_enabled && {
      key: 'card',
      label: details.bank_name ? `Bank (${details.bank_name})` : 'Bank Transfer',
      color: 'sky',
      icon: Building2,
      title: details.bank_account_title,
      number: details.bank_iban,
      qr: details.bank_qr_url,
    },
  ].filter(Boolean);

  if (methods.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
      <div>
        <p className="text-xs font-extrabold text-slate-900">{title}</p>
        {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
      </div>

      <div className="space-y-2">
        {methods.map((m) => {
          const Icon = m.icon;
          const active = selectedMethod === m.key;
          return (
            <div
              key={m.key}
              onClick={() => onSelectMethod(m.key)}
              className={`cursor-pointer rounded-xl border bg-white p-3 transition ${
                active ? 'border-orange-500 ring-1 ring-orange-200' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={active}
                    onChange={() => onSelectMethod(m.key)}
                    className="accent-orange-500"
                  />
                  <Icon className="h-4 w-4 text-slate-600" />
                  <span className="text-xs font-bold text-slate-900">{m.label}</span>
                </div>
                {m.qr && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    <QrCode className="h-3 w-3" /> QR
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pl-6 text-xs">
                <div className="space-y-0.5">
                  {m.title && (
                    <p className="text-[11px] text-slate-600">
                      Title: <strong className="text-slate-900">{m.title}</strong>
                    </p>
                  )}
                  {m.number && (
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-slate-800">{m.number}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyText(m.key, m.number);
                        }}
                        className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100"
                      >
                        {copiedKey === m.key ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        {copiedKey === m.key ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>

                {m.qr && (
                  <img
                    src={m.qr}
                    alt={`${m.label} QR`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onZoomQr({ label: `${title} — ${m.label} QR`, url: m.qr });
                    }}
                    className="h-16 w-16 rounded-lg border border-slate-200 bg-white object-contain hover:opacity-90"
                    title="Click to enlarge QR code"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {details.payment_instructions && (
        <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
          <strong>Instructions:</strong> {details.payment_instructions}
        </p>
      )}
    </div>
  );
}

export default function CheckoutPage({ location }) {
  const { isAuthenticated, user } = useAuth();
  const { cart, subtotal, deliveryFee, total, clearCart } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    recipient_name: user?.name || '',
    phone: user?.phone || '',
    street_address: '',
    area: '',
    landmark: '',
    latitude: '',
    longitude: '',
    save_address: true,
  });
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pinning, setPinning] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentTarget, setPaymentTarget] = useState(''); // 'restaurant' | 'driver'
  const [paymentTargetDriverId, setPaymentTargetDriverId] = useState(null);
  const [paymentReference, setPaymentReference] = useState('');
  const [directOptions, setDirectOptions] = useState({ restaurant: null, drivers: [] });
  const [zoomQr, setZoomQr] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [promoPreview, setPromoPreview] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useEffect(() => {
    if (!cart?.restaurant?.id) return;
    api
      .get(`/restaurants/${cart.restaurant.id}/direct-payment-options`)
      .then((res) => {
        const d = res.data?.data;
        setDirectOptions({
          restaurant: d?.restaurant?.details ? d.restaurant : null,
          drivers: Array.isArray(d?.drivers) ? d.drivers : [],
        });
      })
      .catch(() => setDirectOptions({ restaurant: null, drivers: [] }));
  }, [cart?.restaurant?.id]);

  useEffect(() => {
    if (!isAuthenticated) return;
    api
      .get('/addresses')
      .then((res) => {
        const list = res.data?.data || [];
        setAddresses(list);
        if (list.length > 0) {
          const defaultAddr = list.find((a) => a.is_default) || list[0];
          setSelectedAddressId(String(defaultAddr.id));
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      })
      .catch(() => setUseNewAddress(true));
  }, [isAuthenticated]);

  const pinCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setPinning(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNewAddress((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setPinning(false);
      },
      () => setPinning(false),
      { timeout: 6000 }
    );
  };

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-slate-500">
          Add some food items before proceeding to checkout.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse Restaurants
        </Link>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">Sign in to place your order</h1>
          <p className="mt-2 text-sm text-slate-500">
            Your cart from <strong>{cart.restaurant?.name}</strong> is saved and ready.
          </p>
          <Link
            to="/login?redirect=/checkout"
            className="mt-6 inline-block rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-orange-600"
          >
            Sign in or Create Account
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      restaurant_id: cart.restaurant.id,
      payment_method: paymentMethod,
      payment_target: paymentMethod !== 'cod' ? (paymentTarget || null) : null,
      payment_target_driver_id:
        paymentMethod !== 'cod' && paymentTarget === 'driver' ? paymentTargetDriverId : null,
      payment_reference: paymentMethod !== 'cod' ? (paymentReference.trim() || null) : null,
      coupon_code: appliedCoupon || null,
      customer_notes: customerNotes.trim() || null,
      items: cart.items.map((item) => ({
        menu_item_id: item.menu_item_id,
        quantity: item.quantity,
        special_instructions: item.special_instructions || null,
        selected_option_ids: item.selected_option_ids || [],
        unavailable_action: item.unavailable_action || 'remove_item',
      })),
    };

    if (useNewAddress) {
      payload.new_address = {
        ...newAddress,
        latitude: newAddress.latitude ? Number(newAddress.latitude) : null,
        longitude: newAddress.longitude ? Number(newAddress.longitude) : null,
      };
    } else {
      payload.address_id = Number(selectedAddressId);
    }

    try {
      const res = await api.post('/orders', payload);
      const order = res.data?.data;
      clearCart();
      navigate(`/profile?tab=active&order=${order?.order_number || ''}`);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-extrabold text-slate-900">{t('checkout_cod_title')}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {t('ordering_from')} <strong className="text-slate-800">{cart.restaurant?.name}</strong> •{' '}
        {location.selectedCity?.name || 'Sukkur'}
      </p>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Delivery Address */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-orange-500" />
                <h2 className="text-base font-bold text-slate-900">{t('delivery_address')}</h2>
              </div>
              {addresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setUseNewAddress((v) => !v)}
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  {useNewAddress ? t('choose_saved_address') : t('add_new_address')}
                </button>
              )}
            </div>

            {!useNewAddress && addresses.length > 0 ? (
              <div className="space-y-3">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                      String(selectedAddressId) === String(addr.id)
                        ? 'border-orange-500 bg-orange-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="address_id"
                      value={addr.id}
                      checked={String(selectedAddressId) === String(addr.id)}
                      onChange={() => setSelectedAddressId(String(addr.id))}
                      className="mt-1 accent-orange-500"
                    />
                    <div className="flex-1 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{addr.label}</span>
                        {addr.is_default && (
                          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                            {t('default_badge')}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-slate-700">{addr.street_address}</p>
                      <p className="text-xs text-slate-500">
                        {[addr.area, addr.landmark].filter(Boolean).join(' • ')} • {addr.phone}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder={t('label_placeholder')}
                  value={newAddress.label}
                  onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  required
                  placeholder={t('phone_placeholder_eg')}
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  required
                  placeholder={t('street_placeholder')}
                  value={newAddress.street_address}
                  onChange={(e) => setNewAddress({ ...newAddress, street_address: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder={t('area_placeholder')}
                  value={newAddress.area}
                  onChange={(e) => setNewAddress({ ...newAddress, area: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  placeholder={t('landmark_placeholder')}
                  value={newAddress.landmark}
                  onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                  <button
                    type="button"
                    onClick={pinCurrentLocation}
                    disabled={pinning}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-300"
                  >
                    <LocateFixed className={`h-3.5 w-3.5 text-orange-500 ${pinning ? 'animate-spin' : ''}`} />
                    {newAddress.latitude
                      ? `Pinned: ${newAddress.latitude}, ${newAddress.longitude}`
                      : t('pin_gps_optional')}
                  </button>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={newAddress.save_address}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, save_address: e.target.checked })
                      }
                      className="accent-orange-500"
                    />
                    {t('save_address_future')}
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Banknote className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">{t('payment_method')}</h2>
            </div>

            {/* COD option */}
            <label
              className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-4 transition ${
                paymentMethod === 'cod'
                  ? 'border-emerald-500 bg-emerald-50/50'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="payment_choice"
                checked={paymentMethod === 'cod'}
                onChange={() => {
                  setPaymentMethod('cod');
                  setPaymentTarget('');
                  setPaymentTargetDriverId(null);
                }}
                className="accent-emerald-600"
              />
              <CheckCircle2 className={`h-5 w-5 ${paymentMethod === 'cod' ? 'text-emerald-600' : 'text-slate-400'}`} />
              <div>
                <p className="text-sm font-bold text-slate-900">{t('cod_full_label')}</p>
                <p className="text-xs text-slate-600">
                  {t('cod_pay_rider_msg')} Rs. {total.toLocaleString()}
                </p>
              </div>
            </label>

            {/* Restaurant Direct Payment (only shown when enabled by Admin) */}
            {directOptions.restaurant?.details && (
              <DirectPaymentCard
                title={`Pay Restaurant Directly — ${directOptions.restaurant.name}`}
                subtitle="Transfer directly to the restaurant's bank account or wallet / QR code."
                details={directOptions.restaurant.details}
                selectedMethod={paymentTarget === 'restaurant' ? paymentMethod : ''}
                onSelectMethod={(method) => {
                  setPaymentMethod(method);
                  setPaymentTarget('restaurant');
                  setPaymentTargetDriverId(null);
                }}
                onZoomQr={(qr) => setZoomQr(qr)}
              />
            )}

            {/* Driver / Rider Direct Payment (only shown for online riders enabled by Admin) */}
            {directOptions.drivers.length > 0 && (
              <div className="space-y-2.5 pt-1">
                {directOptions.drivers.map((drv) => (
                  <DirectPaymentCard
                    key={drv.id}
                    title={`Pay Rider Directly — ${drv.name}`}
                    subtitle={`Available online (${drv.vehicle_type}). Pay directly to rider's account / QR code.`}
                    details={drv.details}
                    selectedMethod={
                      paymentTarget === 'driver' && paymentTargetDriverId === drv.id
                        ? paymentMethod
                        : ''
                    }
                    onSelectMethod={(method) => {
                      setPaymentMethod(method);
                      setPaymentTarget('driver');
                      setPaymentTargetDriverId(drv.id);
                    }}
                    onZoomQr={(qr) => setZoomQr(qr)}
                  />
                ))}
              </div>
            )}

            {paymentMethod !== 'cod' && (
              <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-3 space-y-1.5">
                <label className="block text-xs font-bold text-slate-800">
                  Transaction Reference / TID (optional)
                </label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="Enter TID / Reference ID after sending payment"
                  className="w-full rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
                />
              </div>
            )}

            {!directOptions.restaurant?.details && directOptions.drivers.length === 0 && (
              <p className="text-xs text-slate-400">
                {t('wallets_coming_soon')}
              </p>
            )}
          </div>

          {/* Order Notes */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label className="mb-2 block text-sm font-bold text-slate-900">
              {t('instructions_label')}
            </label>
            <textarea
              rows={2}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder={t('instructions_placeholder')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
            />
          </div>
        </div>

        {/* Receipt Summary */}
        <div>
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">{t('order_summary')}</h2>
            <ul className="mt-4 divide-y divide-slate-100 text-sm">
              {cart.items.map((item, idx) => (
                <li key={idx} className="flex justify-between gap-2 py-2.5">
                  <div>
                    <p className="font-semibold text-slate-800">
                      {item.quantity}x {item.name}
                    </p>
                    {item.selected_options?.length > 0 && (
                      <p className="text-xs text-slate-500">
                        {item.selected_options.map((o) => o.name).join(', ')}
                      </p>
                    )}
                    {item.special_instructions && (
                      <p className="text-xs italic text-slate-400">{item.special_instructions}</p>
                    )}
                    {item.unavailable_action && item.unavailable_action !== 'remove_item' && (
                      <p className="text-[11px] text-amber-700">
                        {t('if_unavailable')} {UNAVAILABLE_ACTION_LABELS[item.unavailable_action]}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-medium text-slate-700">
                    Rs. {(item.unit_price * item.quantity).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-slate-200 pt-3">
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Coupon Code</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. SAVE15)"
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs uppercase outline-none focus:border-orange-500"
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon('');
                      setCouponInput('');
                      setPromoPreview(null);
                      setCouponError('');
                    }}
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={checkingCoupon || !couponInput.trim()}
                    onClick={async () => {
                      setCheckingCoupon(true);
                      setCouponError('');
                      try {
                        const res = await api.post('/promotions/preview', {
                          restaurant_id: cart.restaurant.id,
                          coupon_code: couponInput.trim().toUpperCase(),
                          items: cart.items.map((it) => ({
                            menu_item_id: it.menu_item_id,
                            quantity: it.quantity,
                          })),
                        });
                        setPromoPreview(res.data?.data || null);
                        setAppliedCoupon(couponInput.trim().toUpperCase());
                      } catch (err) {
                        setPromoPreview(null);
                        setAppliedCoupon('');
                        setCouponError(getApiErrorMessage(err));
                      } finally {
                        setCheckingCoupon(false);
                      }
                    }}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {checkingCoupon ? '...' : 'Apply'}
                  </button>
                )}
              </div>
              {couponError && <p className="mt-1 text-[11px] font-semibold text-red-600">{couponError}</p>}
              {promoPreview?.note && <p className="mt-1 text-[11px] font-medium text-amber-700">{promoPreview.note}</p>}
              {promoPreview?.applied_label && !couponError && (
                <p className="mt-1 text-[11px] font-bold text-emerald-700">
                  Applied: {promoPreview.applied_label}
                </p>
              )}
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t('subtotal')}</span>
                <span>Rs. {(promoPreview?.original_subtotal ?? subtotal).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t('delivery_fee')}</span>
                <span>Rs. {(promoPreview?.effective_delivery_fee ?? deliveryFee).toLocaleString()}</span>
              </div>
              {promoPreview?.discount_amount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-600">
                  <span>Discount ({promoPreview.applied_label})</span>
                  <span>- Rs. {Number(promoPreview.discount_amount).toLocaleString()}</span>
                </div>
              )}
              {promoPreview?.delivery_discount_amount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-600">
                  <span>Free Delivery</span>
                  <span>- Rs. {Number(promoPreview.delivery_discount_amount).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <span>{t('total_payable_cod')}</span>
                <span>Rs. {(promoPreview?.total_amount ?? total).toLocaleString()}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:bg-slate-300"
            >
              {submitting
                ? t('placing_order')
                : paymentMethod === 'cod'
                ? `${t('confirm_cod_order')} (Rs. ${total.toLocaleString()})`
                : `Place Order — Direct Pay (Rs. ${total.toLocaleString()})`}
            </button>
          </div>
        </div>
      </form>

      {zoomQr && (
        <div
          onClick={() => setZoomQr(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-sm rounded-2xl bg-white p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-xs font-extrabold text-slate-900">{zoomQr.label}</p>
              <button
                type="button"
                onClick={() => setZoomQr(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={zoomQr.url}
              alt={zoomQr.label}
              className="mx-auto max-h-[65vh] w-full rounded-xl border border-slate-200 object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
