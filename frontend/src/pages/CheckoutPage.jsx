import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Banknote, LocateFixed, CheckCircle2, ArrowLeft } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { UNAVAILABLE_ACTION_LABELS } from '../components/ItemCustomizationModal';

export default function CheckoutPage({ location }) {
  const { isAuthenticated, user } = useAuth();
  const { cart, subtotal, deliveryFee, total, clearCart } = useCart();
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
      payment_method: 'cod',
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
      <h1 className="text-2xl font-extrabold text-slate-900">Checkout (Cash on Delivery)</h1>
      <p className="mt-1 text-sm text-slate-500">
        Ordering from <strong className="text-slate-800">{cart.restaurant?.name}</strong> •{' '}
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
                <h2 className="text-base font-bold text-slate-900">Delivery Address</h2>
              </div>
              {addresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setUseNewAddress((v) => !v)}
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  {useNewAddress ? 'Choose Saved Address' : '+ Add New Address'}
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
                            Default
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
                  placeholder="Label (Home, Office)"
                  value={newAddress.label}
                  onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  required
                  placeholder="Phone number (e.g. 03001234567)"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  required
                  placeholder="Street address, house/flat number"
                  value={newAddress.street_address}
                  onChange={(e) => setNewAddress({ ...newAddress, street_address: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 sm:col-span-2"
                />
                <input
                  type="text"
                  placeholder="Area / Block"
                  value={newAddress.area}
                  onChange={(e) => setNewAddress({ ...newAddress, area: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  placeholder="Nearby Landmark"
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
                      : 'Pin GPS coordinates (optional)'}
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
                    Save this address for future orders
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Banknote className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">Payment Method</h2>
            </div>
            <div className="flex items-center gap-3 rounded-xl border-2 border-emerald-500 bg-emerald-50/50 p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-sm font-bold text-slate-900">Cash on Delivery (COD)</p>
                <p className="text-xs text-slate-600">
                  Pay Rs. {total.toLocaleString()} directly to the rider when your order arrives.
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Digital wallets (Easypaisa, JazzCash, Cards) are coming soon.
            </p>
          </div>

          {/* Order Notes */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label className="mb-2 block text-sm font-bold text-slate-900">
              Delivery / Kitchen Instructions (Optional)
            </label>
            <textarea
              rows={2}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="e.g., Ring bell twice, include extra napkins"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
            />
          </div>
        </div>

        {/* Receipt Summary */}
        <div>
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Order Summary</h2>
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
                        If unavailable: {UNAVAILABLE_ACTION_LABELS[item.unavailable_action]}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-medium text-slate-700">
                    Rs. {(item.unit_price * item.quantity).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery fee</span>
                <span>Rs. {deliveryFee.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <span>Total Payable (COD)</span>
                <span>Rs. {total.toLocaleString()}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:bg-slate-300"
            >
              {submitting ? 'Placing Order...' : `Confirm COD Order (Rs. ${total.toLocaleString()})`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
