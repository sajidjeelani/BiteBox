import { AlertTriangle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';

export default function CartConfirmModal() {
  const { pendingReplace, confirmReplaceCart, cancelReplaceCart } = useCart();
  const { t } = useLanguage();

  if (!pendingReplace) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/55 backdrop-blur-xs"
        onClick={cancelReplaceCart}
      />

      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">{t('new_cart_title')}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              <strong className="text-slate-900">{pendingReplace.currentRestaurantName}</strong> →{' '}
              <strong className="text-slate-900">{pendingReplace.nextRestaurant.name}</strong>
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={cancelReplaceCart}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {t('keep_current_cart')}
          </button>
          <button
            type="button"
            onClick={confirmReplaceCart}
            className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600"
          >
            {t('clear_and_add')}
          </button>
        </div>
      </div>
    </div>
  );
}
