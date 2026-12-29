import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Clock,
  History,
  CreditCard,
  MapPin,
  User,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Flag,
  Star,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import ReportsPortalView from '../components/ReportsPortalView';
import OrderFeedbackModal from '../components/OrderFeedbackModal';
import EmailPreferencesCard from '../components/EmailPreferencesCard';

const ORDER_STEPS = [
  { key: 'pending', labelKey: 'order_placed' },
  { key: 'confirmed', labelKey: 'order_confirmed' },
  { key: 'preparing', labelKey: 'order_preparing' },
  { key: 'ready_for_pickup', labelKey: 'order_ready' },
  { key: 'out_for_delivery', labelKey: 'order_on_the_way' },
  { key: 'delivered', labelKey: 'order_delivered' },
];

const STATUS_BADGE = {
  pending: 'bg-emerald-100 text-emerald-800',
  ordered: 'bg-emerald-100 text-emerald-800',
  confirmed: 'bg-blue-100 text-blue-800',
  preparing: 'bg-indigo-100 text-indigo-800',
  ready_for_pickup: 'bg-purple-100 text-purple-800',
  out_for_delivery: 'bg-orange-100 text-orange-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-800',
  collected: 'bg-emerald-100 text-emerald-800',
  settled: 'bg-blue-100 text-blue-800',
  refunded: 'bg-slate-200 text-slate-700',
};

export default function ProfilePage({ location }) {
  const { user, isAuthenticated, loading: authLoading, refreshProfile } = useAuth();
  const { loadReorder } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = searchParams.get('tab') || 'active';
  const highlightedOrder = searchParams.get('order');

  const [activeOrders, setActiveOrders] = useState([]);
  const [historyOrders, setHistoryOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    phone: '',
    street_address: '',
    area: '',
    landmark: '',
    is_default: false,
  });
  const [notice, setNotice] = useState('');
  const [feedbackOrder, setFeedbackOrder] = useState(null);

  const loadOrders = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [activeRes, historyRes] = await Promise.all([
        api.get('/orders', { params: { scope: 'active' } }),
        api.get('/orders', { params: { scope: 'history' } }),
      ]);
      setActiveOrders(activeRes.data?.data || []);
      setHistoryOrders(historyRes.data?.data || []);
    } catch {
      // Ignore transient polling errors
    }
  }, [isAuthenticated]);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) return;
    const [activeRes, historyRes, payRes, addrRes] = await Promise.all([
      api.get('/orders', { params: { scope: 'active' } }),
      api.get('/orders', { params: { scope: 'history' } }),
      api.get('/payments'),
      api.get('/addresses'),
    ]);
    setActiveOrders(activeRes.data?.data || []);
    setHistoryOrders(historyRes.data?.data || []);
    setPayments(payRes.data?.data || []);
    setAddresses(addrRes.data?.data || []);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login?redirect=/profile');
      return;
    }
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '' });
      setAddressForm((prev) => ({ ...prev, phone: prev.phone || user.phone || '' }));
    }
    loadData();
  }, [authLoading, isAuthenticated, user, navigate, loadData]);

  // Auto-refresh order statuses & driver status every 4 seconds
  useEffect(() => {
    if (!isAuthenticated) return;
    const poll = () => {
      if (document.visibilityState === 'visible') {
        loadOrders();
      }
    };
    const interval = setInterval(poll, 4000);
    document.addEventListener('visibilitychange', poll);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [isAuthenticated, loadOrders]);

  const handleReorder = (order) => {
    if (loadReorder(order)) {
      navigate('/checkout');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setNotice('');
    try {
      await api.post('/addresses', {
        ...addressForm,
        city_id: location.selectedCity?.id || user?.city_id || null,
      });
      setAddressForm({ label: 'Home', phone: user?.phone || '', street_address: '', area: '', landmark: '', is_default: false });
      setNotice('Address added successfully.');
      loadData();
    } catch (err) {
      setNotice(getApiErrorMessage(err));
    }
  };

  const handleSetDefaultAddress = async (id) => {
    setNotice('');
    try {
      await api.put(`/addresses/${id}`, { is_default: true });
      setNotice('Default delivery address updated.');
      loadData();
    } catch (err) {
      setNotice(getApiErrorMessage(err));
    }
  };

  const handleDeleteAddress = async (id) => {
    await api.delete(`/addresses/${id}`);
    loadData();
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setNotice('');
    try {
      await api.put('/profile', profileForm);
      await refreshProfile();
      setNotice('Profile updated successfully.');
    } catch (err) {
      setNotice(getApiErrorMessage(err));
    }
  };

  const tabs = [
    { id: 'active', label: `${t('active_orders')} (${activeOrders.length})`, icon: Clock },
    { id: 'history', label: `${t('order_history')} (${historyOrders.length})`, icon: History },
    { id: 'payments', label: t('payments_cod'), icon: CreditCard },
    { id: 'addresses', label: t('addresses'), icon: MapPin },
    { id: 'reports', label: 'Reports', icon: Flag },
    { id: 'account', label: t('account'), icon: User },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('hello')}, {user?.name}</h1>
          <p className="text-sm text-slate-500">
            {user?.email} {user?.phone ? `• ${user.phone}` : ''}
          </p>
        </div>
        {highlightedOrder && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Order {highlightedOrder} confirmed via COD!
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto border-b border-slate-200 pb-3">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => { setNotice(''); setSearchParams({ tab: id }); }}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === id
                ? 'bg-orange-500 text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-orange-300'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="mb-4 rounded-xl bg-orange-50 px-4 py-2.5 text-sm font-medium text-orange-800">
          {notice}
        </div>
      )}

      {/* Active Orders */}
      {tab === 'active' && (
        <div className="space-y-4">
          {activeOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No active orders right now.
            </div>
          ) : (
            activeOrders.map((order) => {
              const displayStatus = order.status === 'ordered' ? 'pending' : order.status;
              const currentStepIdx = ORDER_STEPS.findIndex((s) => s.key === displayStatus);
              const badgeLabel =
                order.status === 'ordered' || order.status === 'pending'
                  ? 'Placed'
                  : order.status === 'out_for_delivery'
                    ? 'Picked Up'
                    : order.status.replaceAll('_', ' ');
              const isPlacedOnly = displayStatus === 'pending';
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-base font-extrabold text-slate-900">
                        {order.order_number}
                      </span>
                      <span className="ml-2 text-sm font-medium text-slate-500">
                        {order.restaurant?.name}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                        STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {badgeLabel}
                    </span>
                  </div>

                  {order.eta && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800">
                      <Clock className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span>Expected Arrival: {order.eta.label}</span>
                      {order.eta.is_live && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                          Live GPS
                        </span>
                      )}
                    </div>
                  )}

                  {/* Status timeline */}
                  <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {ORDER_STEPS.map((step, idx) => {
                      const done = idx <= currentStepIdx;
                      const barColor = done
                        ? isPlacedOnly
                          ? 'bg-emerald-500'
                          : 'bg-orange-500'
                        : 'bg-slate-200';
                      const textColor = done
                        ? isPlacedOnly
                          ? 'text-emerald-600'
                          : 'text-orange-600'
                        : 'text-slate-400';
                      return (
                        <div key={step.key} className="text-center">
                          <div className={`mx-auto h-2 w-full rounded-full ${barColor}`} />
                          <p className={`mt-1.5 text-[11px] font-semibold ${textColor}`}>
                            {t(step.labelKey)}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {order.driver_status === 'at_restaurant' && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
                      <span className="inline-flex h-2 w-2 shrink-0 animate-pulse rounded-full bg-amber-500" />
                      <span>{t('driver_waiting_msg')}</span>
                    </div>
                  )}

                  {order.driver_status === 'leaving_restaurant' && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-semibold text-sky-800">
                      <span className="inline-flex h-2 w-2 shrink-0 animate-pulse rounded-full bg-sky-500" />
                      <span>{t('order_picked_up_msg')}</span>
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
                    <p className="text-slate-600">
                      {(order.items || []).map((i) => `${i.quantity}x ${i.item_name}`).join(', ')}
                    </p>
                    <p className="font-bold text-slate-900">
                      COD: PKR {Number(order.total_amount).toLocaleString()}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Order History */}
      {tab === 'history' && (
        <div className="space-y-4">
          {historyOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Your past orders will appear here.
            </div>
          ) : (
            historyOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-900">{order.order_number}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                        STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {order.restaurant?.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {(order.items || []).map((i) => `${i.quantity}x ${i.item_name}`).join(', ')}
                  </p>
                  <p className="mt-1 text-xs font-bold text-slate-900">
                    PKR {Number(order.total_amount).toLocaleString()} • {order.payment_method.toUpperCase()}
                  </p>
                  {order.has_feedback && order.feedback && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-amber-700">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        Food: {order.feedback.food_rating}/5
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5">
                        Restaurant: {order.feedback.restaurant_rating}/5
                      </span>
                      {order.feedback.rider_rating && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5">
                          Rider: {order.feedback.rider_rating}/5
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {order.status === 'delivered' && !order.has_feedback && (
                    <button
                      type="button"
                      onClick={() => setFeedbackOrder(order)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                    >
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                      Rate Order
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleReorder(order)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reorder
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Payments / COD */}
      {tab === 'payments' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      No payment records yet.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {p.order_number || `#${p.order_id}`}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        {p.transaction_reference}
                      </td>
                      <td className="px-4 py-3 uppercase text-slate-700">{p.payment_method}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                            STATUS_BADGE[p.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">
                        {p.currency_code} {Number(p.amount).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Addresses */}
      {tab === 'addresses' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className={`flex items-start justify-between gap-3 rounded-2xl border bg-white p-4 shadow-sm transition ${
                  addr.is_default ? 'border-orange-300 ring-1 ring-orange-100' : 'border-slate-200'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{addr.label}</span>
                    {addr.is_default ? (
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                        Default
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                      >
                        Set as Default
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{addr.street_address}</p>
                  <p className="text-xs text-slate-500">
                    {[addr.area, addr.landmark].filter(Boolean).join(' • ')} • {addr.phone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  title="Delete address"
                  className="shrink-0 rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900">Add New Address</h2>
            <input
              type="text"
              required
              placeholder="Label (Home, Office)"
              value={addressForm.label}
              onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-orange-500"
            />
            <input
              type="text"
              required
              placeholder="Phone number"
              value={addressForm.phone}
              onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-orange-500"
            />
            <input
              type="text"
              required
              placeholder="Street address"
              value={addressForm.street_address}
              onChange={(e) => setAddressForm({ ...addressForm, street_address: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-orange-500"
            />
            <input
              type="text"
              placeholder="Area / Block"
              value={addressForm.area}
              onChange={(e) => setAddressForm({ ...addressForm, area: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-orange-500"
            />
            <input
              type="text"
              placeholder="Landmark"
              value={addressForm.landmark}
              onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-orange-500"
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={addressForm.is_default}
                onChange={(e) => setAddressForm({ ...addressForm, is_default: e.target.checked })}
                className="h-4 w-4 accent-orange-500"
              />
              Set as default delivery address
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {/* Account */}
      {tab === 'account' && (
        <form
          onSubmit={handleUpdateProfile}
          className="max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-base font-bold text-slate-900">Account Details</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Full Name</label>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Phone</label>
            <input
              type="text"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
          >
            Save Changes
          </button>
        </form>
      )}

      {tab === 'account' && (
        <div className="mt-5 max-w-lg">
          <EmailPreferencesCard />
        </div>
      )}

      {/* Reports */}
      {tab === 'reports' && (
        <ReportsPortalView title="My Reports & Support" />
      )}

      <OrderFeedbackModal
        order={feedbackOrder}
        onClose={() => setFeedbackOrder(null)}
        onSubmitted={() => {
          setNotice('Thank you for your feedback!');
          loadOrders();
        }}
      />
    </div>
  );
}
