import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { UNAVAILABLE_ACTION_LABELS } from './ItemCustomizationModal';

export default function CartDrawer() {
  const {
    cart,
    subtotal,
    deliveryFee,
    total,
    isDrawerOpen,
    setIsDrawerOpen,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  const minOrder = Number(cart.restaurant?.min_order_amount || 0);
  const meetsMinimum = subtotal >= minOrder;

  const handleCheckout = () => {
    setIsDrawerOpen(false);
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
        onClick={() => setIsDrawerOpen(false)}
      />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-orange-500" />
            <h2 className="text-lg font-bold text-slate-900">{t('your_cart')}</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-500">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="text-base font-semibold text-slate-800">{t('cart_empty')}</p>
              <p className="mt-1 text-sm text-slate-500">
                {t('cart_empty_sub')}
              </p>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between rounded-xl bg-orange-50 px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-orange-600">
                    {t('ordering_from')}
                  </p>
                  <p className="text-sm font-bold text-slate-900">{cart.restaurant?.name}</p>
                </div>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-semibold text-slate-500 hover:text-red-600"
                >
                  {t('clear')}
                </button>
              </div>

              <ul className="divide-y divide-slate-100">
                {cart.items.map((item, idx) => (
                  <li key={`${item.menu_item_id}-${idx}`} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                        {item.selected_options?.length > 0 && (
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.selected_options.map((o) => o.name).join(', ')}
                          </p>
                        )}
                        {item.special_instructions && (
                          <p className="mt-0.5 text-xs italic text-slate-500">
                            {t('note_label')} {item.special_instructions}
                          </p>
                        )}
                        {item.unavailable_action && item.unavailable_action !== 'remove_item' && (
                          <p className="mt-0.5 text-[11px] text-amber-700">
                            {t('if_unavailable')} {UNAVAILABLE_ACTION_LABELS[item.unavailable_action]}
                          </p>
                        )}
                        <p className="mt-1 text-sm font-semibold text-orange-600">
                          Rs. {(item.unit_price * item.quantity).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(idx, -1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-orange-400 hover:text-orange-600"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(idx, 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-orange-400 hover:text-orange-600"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="ml-1 rounded-full p-1 text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t('subtotal')}</span>
                <span>Rs. {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t('delivery_fee')}</span>
                <span>Rs. {deliveryFee.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>{t('total_cod')}</span>
                <span>Rs. {total.toLocaleString()}</span>
              </div>
            </div>

            {!meetsMinimum && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700">
                {t('min_order_prefix')} Rs. {(minOrder - subtotal).toLocaleString()} (Min: Rs.{' '}
                {minOrder.toLocaleString()}) {t('min_order_suffix')}.
              </p>
            )}

            <button
              type="button"
              onClick={handleCheckout}
              disabled={!meetsMinimum}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {t('proceed_to_checkout')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
