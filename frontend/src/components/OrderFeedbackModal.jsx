import { useState } from 'react';
import { Star, X } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';

function StarRow({ label, value, onChange, comment, onCommentChange, placeholder }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-slate-900">{label}</span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              className="p-0.5 transition hover:scale-110"
              aria-label={`${label} ${star} stars`}
            >
              <Star
                className={`h-5 w-5 ${
                  star <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                }`}
              />
            </button>
          ))}
        </div>
      </div>
      <textarea
        rows={2}
        value={comment}
        onChange={(e) => onCommentChange(e.target.value)}
        placeholder={placeholder}
        className="mt-2.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
      />
    </div>
  );
}

export default function OrderFeedbackModal({ order, onClose, onSubmitted }) {
  const [foodRating, setFoodRating] = useState(5);
  const [foodComment, setFoodComment] = useState('');
  const [restaurantRating, setRestaurantRating] = useState(5);
  const [restaurantComment, setRestaurantComment] = useState('');
  const [riderRating, setRiderRating] = useState(5);
  const [riderComment, setRiderComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!order) return null;

  const hasRider = Boolean(order.rider_id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post(`/orders/${order.id}/feedback`, {
        food_rating: foodRating,
        food_comment: foodComment.trim() || null,
        restaurant_rating: restaurantRating,
        restaurant_comment: restaurantComment.trim() || null,
        rider_rating: hasRider ? riderRating : null,
        rider_comment: hasRider ? riderComment.trim() || null : null,
      });
      onSubmitted?.();
      onClose?.();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Rate Order {order.order_number}
            </h3>
            <p className="text-xs text-slate-500">{order.restaurant?.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <div className="mt-4 space-y-3">
          <StarRow
            label="Food Quality & Taste"
            value={foodRating}
            onChange={setFoodRating}
            comment={foodComment}
            onCommentChange={setFoodComment}
            placeholder="How was the food? (Optional)"
          />
          <StarRow
            label="Restaurant Service & Packaging"
            value={restaurantRating}
            onChange={setRestaurantRating}
            comment={restaurantComment}
            onCommentChange={setRestaurantComment}
            placeholder="Any feedback for the restaurant? (Optional)"
          />
          {hasRider && (
            <StarRow
              label="Delivery Rider"
              value={riderRating}
              onChange={setRiderRating}
              comment={riderComment}
              onCommentChange={setRiderComment}
              placeholder="How was the delivery experience? (Optional)"
            />
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </div>
      </form>
    </div>
  );
}
