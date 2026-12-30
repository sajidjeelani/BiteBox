<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\CouponUsage;
use App\Models\FreeDeliveryOffer;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class PromotionService
{
    /**
     * Compute active scheduled discount for a single menu item.
     */
    public function computeItemPrice(MenuItem $item): array
    {
        $original = (float) $item->price;
        $now = now();

        if (
            $item->discount_active &&
            $item->discount_type &&
            $item->discount_value !== null &&
            (float) $item->discount_value > 0 &&
            (! $item->discount_starts_at || $item->discount_starts_at->lte($now)) &&
            (! $item->discount_expires_at || $item->discount_expires_at->gte($now))
        ) {
            $savings = $item->discount_type === 'percentage'
                ? round($original * min(100, (float) $item->discount_value) / 100, 2)
                : min($original, round((float) $item->discount_value, 2));
            $effective = max(0, round($original - $savings, 2));
            $pct = $original > 0 ? (int) round(($savings / $original) * 100) : 0;

            return [
                'original_price' => $original,
                'effective_price' => $effective,
                'savings' => $savings,
                'discount_percent' => $pct,
                'has_discount' => $savings > 0,
            ];
        }

        if ($item->discount_price !== null && (float) $item->discount_price < $original) {
            $effective = max(0, (float) $item->discount_price);
            $savings = round($original - $effective, 2);
            $pct = $original > 0 ? (int) round(($savings / $original) * 100) : 0;

            return [
                'original_price' => $original,
                'effective_price' => $effective,
                'savings' => $savings,
                'discount_percent' => $pct,
                'has_discount' => $savings > 0,
            ];
        }

        return [
            'original_price' => $original,
            'effective_price' => $original,
            'savings' => 0.0,
            'discount_percent' => 0,
            'has_discount' => false,
        ];
    }

    /**
     * Validate a coupon code strictly on the server side.
     */
    public function validateCouponForOrder(
        string $code,
        User $customer,
        Restaurant $restaurant,
        float $originalSubtotal,
        bool $lock = false
    ): Coupon {
        $normalized = strtoupper(trim($code));
        $query = Coupon::where('code', $normalized);
        if ($lock) {
            $query->lockForUpdate();
        }
        $coupon = $query->first();

        if (! $coupon) {
            throw ValidationException::withMessages(['coupon_code' => ['Invalid coupon code.']]);
        }
        if (! $coupon->is_active) {
            throw ValidationException::withMessages(['coupon_code' => ['This coupon code is currently inactive.']]);
        }
        if ($coupon->starts_at && $coupon->starts_at->isFuture()) {
            throw ValidationException::withMessages(['coupon_code' => ['This coupon is not active yet.']]);
        }
        if ($coupon->expires_at && $coupon->expires_at->isPast()) {
            throw ValidationException::withMessages(['coupon_code' => ['This coupon code has expired.']]);
        }
        if ($coupon->scope === 'restaurant' && (int) $coupon->restaurant_id !== (int) $restaurant->id) {
            throw ValidationException::withMessages(['coupon_code' => ['This coupon is only valid for another restaurant.']]);
        }
        if ($coupon->audience === 'specific') {
            $allowedIds = array_map('intval', $coupon->target_user_ids ?? []);
            if (! in_array((int) $customer->id, $allowedIds, true)) {
                throw ValidationException::withMessages(['coupon_code' => ['This coupon is not available for your account.']]);
            }
        }
        if ($originalSubtotal < (float) $coupon->min_order_amount) {
            throw ValidationException::withMessages([
                'coupon_code' => ['Minimum order amount for this coupon is Rs. ' . number_format((float) $coupon->min_order_amount, 0) . '.'],
            ]);
        }
        if ($coupon->usage_limit_total !== null && $coupon->used_count >= $coupon->usage_limit_total) {
            throw ValidationException::withMessages(['coupon_code' => ['This coupon has reached its total usage limit.']]);
        }
        if ($coupon->usage_limit_per_user !== null) {
            $userUses = CouponUsage::where('coupon_id', $coupon->id)
                ->where('user_id', $customer->id)
                ->where('status', 'applied')
                ->count();
            if ($userUses >= $coupon->usage_limit_per_user) {
                throw ValidationException::withMessages(['coupon_code' => ['You have already used this coupon the maximum allowed times.']]);
            }
        }

        return $coupon;
    }

    /**
     * Evaluate all eligible promotions and apply ONLY 1 promotion per order (highest discount wins).
     * Free delivery funding rule: restaurant covers Own Delivery; platform covers BiteBox Fleet.
     */
    public function evaluateBestPromotion(
        User $customer,
        Restaurant $restaurant,
        float $originalSubtotal,
        float $itemDiscountSavings,
        float $deliveryFee,
        ?string $couponCode = null,
        ?float $distanceKm = null,
        ?string $deliveryZone = null,
        bool $lockCoupon = false
    ): array {
        $deliveryCoveredBy = ($restaurant->delivery_mode === 'own_delivery') ? 'restaurant' : 'platform';

        $candidates = [];

        // 1. Food item discount candidate
        if ($itemDiscountSavings > 0) {
            $candidates[] = [
                'type' => 'item_discount',
                'label' => 'Food Item Discount',
                'total_savings' => round($itemDiscountSavings, 2),
                'order_discount' => round($itemDiscountSavings, 2),
                'delivery_discount' => 0.0,
                'platform_discount' => 0.0,
                'restaurant_discount' => round($itemDiscountSavings, 2),
                'delivery_cost_covered_by' => null,
                'coupon' => null,
                'free_delivery_offer' => null,
            ];
        }

        // 2. Coupon code candidate
        $validatedCoupon = null;
        if ($couponCode !== null && trim($couponCode) !== '') {
            $validatedCoupon = $this->validateCouponForOrder($couponCode, $customer, $restaurant, $originalSubtotal, $lockCoupon);

            $orderDisc = 0.0;
            $delivDisc = 0.0;
            if ($validatedCoupon->discount_type === 'free_delivery') {
                $delivDisc = $deliveryFee;
            } elseif ($validatedCoupon->discount_type === 'percentage') {
                $orderDisc = round($originalSubtotal * min(100, (float) $validatedCoupon->discount_value) / 100, 2);
                if ($validatedCoupon->max_discount_amount !== null) {
                    $orderDisc = min($orderDisc, (float) $validatedCoupon->max_discount_amount);
                }
            } else {
                $orderDisc = min($originalSubtotal, round((float) $validatedCoupon->discount_value, 2));
            }

            $isRestaurantFunded = $validatedCoupon->funding_source === 'restaurant' || $validatedCoupon->scope === 'restaurant';
            $candidates[] = [
                'type' => 'coupon',
                'label' => "Coupon {$validatedCoupon->code}",
                'total_savings' => round($orderDisc + $delivDisc, 2),
                'order_discount' => $orderDisc,
                'delivery_discount' => $delivDisc,
                'platform_discount' => $isRestaurantFunded ? 0.0 : $orderDisc,
                'restaurant_discount' => $isRestaurantFunded ? $orderDisc : 0.0,
                'delivery_cost_covered_by' => $delivDisc > 0 ? $deliveryCoveredBy : null,
                'coupon' => $validatedCoupon,
                'free_delivery_offer' => null,
            ];
        }

        // 3. Free delivery offer candidate
        $now = now();
        $offers = FreeDeliveryOffer::where('is_active', true)
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>=', $now))
            ->get();

        foreach ($offers as $offer) {
            if ($offer->usage_limit_total !== null && $offer->used_count >= $offer->usage_limit_total) {
                continue;
            }
            if ($originalSubtotal < (float) $offer->min_order_amount) {
                continue;
            }
            if ($offer->audience === 'specific') {
                $allowed = array_map('intval', $offer->target_user_ids ?? []);
                if (! in_array((int) $customer->id, $allowed, true)) {
                    continue;
                }
            }
            if ($offer->restaurant_scope === 'selected') {
                $allowedRests = array_map('intval', $offer->restaurant_ids ?? []);
                if (! in_array((int) $restaurant->id, $allowedRests, true)) {
                    continue;
                }
            }
            if (! empty($offer->city_ids)) {
                $allowedCities = array_map('intval', $offer->city_ids);
                if (! in_array((int) $restaurant->city_id, $allowedCities, true)) {
                    continue;
                }
            }
            if ($offer->max_distance_km !== null && $distanceKm !== null && $distanceKm > (float) $offer->max_distance_km) {
                continue;
            }
            if (! empty($offer->delivery_zones) && $deliveryZone) {
                $matched = collect($offer->delivery_zones)->contains(
                    fn ($z) => str_contains(strtolower($deliveryZone), strtolower((string) $z))
                );
                if (! $matched) {
                    continue;
                }
            }

            if ($deliveryFee > 0) {
                $candidates[] = [
                    'type' => 'free_delivery',
                    'label' => $offer->title,
                    'total_savings' => round($deliveryFee, 2),
                    'order_discount' => 0.0,
                    'delivery_discount' => round($deliveryFee, 2),
                    'platform_discount' => 0.0,
                    'restaurant_discount' => 0.0,
                    'delivery_cost_covered_by' => $deliveryCoveredBy,
                    'coupon' => null,
                    'free_delivery_offer' => $offer,
                ];
                break;
            }
        }

        // 4. Customer available 20% referral reward (one-time, one order, platform-funded)
        $referralReward = app(ReferralService::class)->getAvailableCustomerReward($customer);
        if ($referralReward) {
            $pct = min(100, (float) $referralReward->reward_value);
            $refDisc = round($originalSubtotal * $pct / 100, 2);
            if ($refDisc > 0) {
                $candidates[] = [
                    'type' => 'referral_reward',
                    'label' => "Referral Reward ({$pct}% Off)",
                    'total_savings' => $refDisc,
                    'order_discount' => $refDisc,
                    'delivery_discount' => 0.0,
                    'platform_discount' => $refDisc,
                    'restaurant_discount' => 0.0,
                    'delivery_cost_covered_by' => null,
                    'coupon' => null,
                    'free_delivery_offer' => null,
                    'referral_reward' => $referralReward,
                ];
            }
        }

        if (empty($candidates)) {
            return [
                'applied_promotion_type' => null,
                'applied_label' => null,
                'discount_amount' => 0.0,
                'delivery_discount_amount' => 0.0,
                'platform_discount_amount' => 0.0,
                'restaurant_discount_amount' => 0.0,
                'delivery_cost_covered_by' => null,
                'coupon' => null,
                'free_delivery_offer' => null,
                'referral_reward' => null,
                'candidates_count' => 0,
                'note' => null,
            ];
        }

        usort($candidates, fn ($a, $b) => $b['total_savings'] <=> $a['total_savings']);
        $winner = $candidates[0];

        return [
            'applied_promotion_type' => $winner['type'],
            'applied_label' => $winner['label'],
            'discount_amount' => $winner['order_discount'],
            'delivery_discount_amount' => $winner['delivery_discount'],
            'platform_discount_amount' => $winner['platform_discount'],
            'restaurant_discount_amount' => $winner['restaurant_discount'],
            'delivery_cost_covered_by' => $winner['delivery_cost_covered_by'],
            'coupon' => $winner['coupon'],
            'free_delivery_offer' => $winner['free_delivery_offer'],
            'referral_reward' => $winner['referral_reward'] ?? null,
            'candidates_count' => count($candidates),
            'note' => count($candidates) > 1
                ? "Only 1 promotion can apply per order. Applied best offer: {$winner['label']} (saved Rs. " . number_format($winner['total_savings'], 0) . ').'
                : null,
        ];
    }

    /**
     * Release coupon usage when an order is cancelled so customer/global limits are restored.
     */
    public function releaseCouponUsage(Order $order): void
    {
        $usages = CouponUsage::where('order_id', $order->id)
            ->where('status', 'applied')
            ->get();

        foreach ($usages as $usage) {
            $usage->update(['status' => 'released']);
            Coupon::where('id', $usage->coupon_id)
                ->where('used_count', '>', 0)
                ->decrement('used_count');
        }
    }
}
