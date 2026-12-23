import { useEffect, useMemo, useState } from 'react';
import { X, Plus, Minus, Flame, Utensils, Check } from 'lucide-react';
import { getDishImage } from '../utils/foodImages';

export const UNAVAILABLE_ACTION_LABELS = {
  remove_item: 'Remove it from my order',
  cancel_order: 'Cancel the entire order',
  call_me: 'Call me',
};

export default function ItemCustomizationModal({ item, restaurant, onClose, onAdd }) {
  const [imgError, setImgError] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState('');
  const [unavailableAction, setUnavailableAction] = useState('remove_item');
  const [selections, setSelections] = useState({});

  const optionGroups = useMemo(() => item?.option_groups || [], [item]);

  useEffect(() => {
    setImgError(false);
    setQuantity(1);
    setInstructions('');
    setUnavailableAction('remove_item');
    setSelections({});
  }, [item?.id]);

  // Prevent background scroll while modal is open
  useEffect(() => {
    if (!item) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [item]);

  if (!item || !restaurant) return null;

  const basePrice = Number(item.effective_price ?? item.discount_price ?? item.price);
  const originalPrice = Number(item.price || basePrice);
  const hasDiscount = item.discount_price !== null && Number(item.discount_price) < originalPrice;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - basePrice) / originalPrice) * 100)
    : 0;

  const handleToggleOption = (group, option) => {
    setSelections((prev) => {
      const current = prev[group.id] || [];
      if (group.selection_type === 'single') {
        return { ...prev, [group.id]: [option.id] };
      }
      const exists = current.includes(option.id);
      if (exists) {
        return { ...prev, [group.id]: current.filter((id) => id !== option.id) };
      }
      if (group.max_selections && current.length >= group.max_selections) {
        return prev;
      }
      return { ...prev, [group.id]: [...current, option.id] };
    });
  };

  const isGroupSatisfied = (group) => {
    if (!group.is_required) return true;
    const selectedCount = (selections[group.id] || []).length;
    return selectedCount >= Math.max(1, group.min_selections || 1);
  };

  const allRequiredSatisfied = optionGroups.every(isGroupSatisfied);

  const selectedOptionObjects = optionGroups.flatMap((group) => {
    const ids = selections[group.id] || [];
    return (group.options || [])
      .filter((opt) => ids.includes(opt.id))
      .map((opt) => ({
        option_id: opt.id,
        group_name: group.name,
        name: opt.name,
        price_delta: Number(opt.price_delta || 0),
      }));
  });

  const optionsTotal = selectedOptionObjects.reduce((sum, opt) => sum + opt.price_delta, 0);
  const unitTotal = basePrice + optionsTotal;
  const lineTotal = unitTotal * quantity;

  const handleSubmit = () => {
    if (!allRequiredSatisfied) return;
    onAdd({
      restaurant,
      item,
      quantity,
      specialInstructions: instructions.trim(),
      selectedOptions: selectedOptionObjects,
      unavailableAction,
      unitPrice: unitTotal,
    });
    onClose();
  };

  const imageSrc = getDishImage(item, restaurant);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="absolute inset-0 bg-slate-900/55 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Floating Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3.5 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-md transition hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Header Image */}
          <div className="relative h-56 w-full bg-gradient-to-br from-orange-500 to-amber-400">
            {imageSrc && !imgError ? (
              <img
                src={imageSrc}
                alt={item.name}
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-white/80">
                <Utensils className="h-14 w-14" />
              </div>
            )}
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            {/* Title & Price */}
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">{item.name}</h2>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-lg font-extrabold text-orange-600">
                  Rs. {basePrice.toLocaleString()}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-sm text-slate-400 line-through">
                      Rs. {originalPrice.toLocaleString()}
                    </span>
                    <span className="rounded-full bg-orange-50 px-2 py-0.5 text-xs font-bold text-orange-600">
                      {discountPercent}% off
                    </span>
                  </>
                )}
              </div>
              {item.description && (
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.description}</p>
              )}
            </div>

            {/* Option Groups (Size, Flavour, Crust, Add-ons) */}
            {optionGroups.map((group) => {
              const satisfied = isGroupSatisfied(group);
              const selectedIds = selections[group.id] || [];
              const highlightRequired = group.is_required && !satisfied;

              return (
                <div
                  key={group.id}
                  className={`rounded-2xl border p-4 transition ${
                    highlightRequired
                      ? 'border-orange-200 bg-orange-50/50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">{group.name}</h3>
                      <p className="text-xs font-medium text-slate-500">
                        {group.selection_type === 'single'
                          ? 'Select 1'
                          : `Select up to ${group.max_selections || (group.options || []).length}`}
                      </p>
                    </div>

                    {group.is_required ? (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          satisfied
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-orange-500 text-white'
                        }`}
                      >
                        {satisfied ? (
                          <>
                            <Check className="h-3 w-3" />
                            Done
                          </>
                        ) : (
                          'Required'
                        )}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        Optional
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-slate-200/70">
                    {(group.options || []).map((opt) => {
                      const checked = selectedIds.includes(opt.id);
                      const priceDelta = Number(opt.price_delta || 0);
                      return (
                        <label
                          key={opt.id}
                          className="flex cursor-pointer items-center justify-between gap-3 py-3 transition hover:opacity-90"
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type={group.selection_type === 'single' ? 'radio' : 'checkbox'}
                              name={`group-${group.id}`}
                              checked={checked}
                              onChange={() => handleToggleOption(group, opt)}
                              className="h-4 w-4 accent-orange-500"
                            />
                            <div>
                              <span className="text-sm font-semibold text-slate-800">
                                {opt.name}
                              </span>
                              {opt.is_popular && (
                                <span className="mt-0.5 flex items-center gap-0.5 text-[11px] font-semibold text-orange-600">
                                  <Flame className="h-3 w-3 fill-orange-500 text-orange-500" />
                                  Popular
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-slate-700">
                            {priceDelta > 0 ? `+ Rs. ${priceDelta.toLocaleString()}` : 'Free'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Special Instructions */}
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Special instructions</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Special requests are subject to the restaurant&apos;s approval. Tell us here!
              </p>
              <textarea
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. No mayo, extra spicy, less oil"
                className="mt-2.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-orange-500"
              />
            </div>

            {/* If this item is not available */}
            <div>
              <label
                htmlFor="unavailable-action"
                className="mb-2 block text-base font-extrabold text-slate-900"
              >
                If this item is not available
              </label>
              <select
                id="unavailable-action"
                value={unavailableAction}
                onChange={(e) => setUnavailableAction(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium text-slate-800 outline-none focus:border-orange-500"
              >
                <option value="remove_item">Remove it from my order</option>
                <option value="cancel_order">Cancel the entire order</option>
                <option value="call_me">Call me</option>
              </select>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Bar */}
        <div className="flex items-center gap-3 border-t border-slate-200 bg-white px-5 py-4 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-700 hover:border-orange-400 hover:text-orange-600"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center text-sm font-extrabold text-slate-900">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-700 hover:border-orange-400 hover:text-orange-600"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!allRequiredSatisfied}
            className="flex-1 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {allRequiredSatisfied
              ? `Add to cart • Rs. ${lineTotal.toLocaleString()}`
              : 'Select required options to continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
