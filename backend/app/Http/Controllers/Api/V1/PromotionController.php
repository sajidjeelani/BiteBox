<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Coupon;
use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Services\PromotionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PromotionController extends BaseApiController
{
    public function publicRestaurantCoupons(string $identifier): JsonResponse
    {
        $restaurant = is_numeric($identifier)
            ? Restaurant::findOrFail((int) $identifier)
            : Restaurant::where('slug', $identifier)->firstOrFail();

        $now = now();
        $coupons = Coupon::where('is_active', true)
            ->where('is_public', true)
            ->where('audience', 'all')
            ->where('scope', 'restaurant')
            ->where('restaurant_id', $restaurant->id)
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>=', $now))
            ->where(fn ($q) => $q->whereNull('usage_limit_total')->orWhereColumn('used_count', '<', 'usage_limit_total'))
            ->latest('id')
            ->get()
            ->map(fn (Coupon $c) => [
                'id' => $c->id,
                'code' => $c->code,
                'title' => $c->title,
                'description' => $c->description,
                'discount_type' => $c->discount_type,
                'discount_value' => (float) $c->discount_value,
                'min_order_amount' => (float) $c->min_order_amount,
                'max_discount_amount' => $c->max_discount_amount !== null ? (float) $c->max_discount_amount : null,
                'expires_at' => $c->expires_at?->toIso8601String(),
            ]);

        return $this->successResponse($coupons, 'Public restaurant coupons retrieved.');
    }

    public function preview(Request $request, PromotionService $promotionService): JsonResponse
    {
        $data = $request->validate([
            'restaurant_id' => 'required|integer|exists:restaurants,id',
            'items' => 'required|array|min:1',
            'items.*.menu_item_id' => 'required|integer',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.options_delta' => 'nullable|numeric|min:0',
            'coupon_code' => 'nullable|string|max:50',
            'delivery_zone' => 'nullable|string|max:120',
            'distance_km' => 'nullable|numeric|min:0',
        ]);

        $restaurant = Restaurant::with('city')->findOrFail($data['restaurant_id']);
        $originalSubtotal = 0.0;
        $itemDiscountSavings = 0.0;

        foreach ($data['items'] as $entry) {
            $item = MenuItem::where('id', $entry['menu_item_id'])
                ->where('restaurant_id', $restaurant->id)
                ->first();
            if (! $item) {
                continue;
            }
            $qty = (int) $entry['quantity'];
            $optDelta = (float) ($entry['options_delta'] ?? 0);
            $pricing = $promotionService->computeItemPrice($item);
            $originalSubtotal += ($pricing['original_price'] + $optDelta) * $qty;
            $itemDiscountSavings += $pricing['savings'] * $qty;
        }

        $originalSubtotal = round($originalSubtotal, 2);
        $itemDiscountSavings = round($itemDiscountSavings, 2);
        $deliveryFee = (float) ($restaurant->delivery_fee ?? $restaurant->city?->default_delivery_fee ?? 80.00);

        try {
            $promo = $promotionService->evaluateBestPromotion(
                customer: $request->user(),
                restaurant: $restaurant,
                originalSubtotal: $originalSubtotal,
                itemDiscountSavings: $itemDiscountSavings,
                deliveryFee: $deliveryFee,
                couponCode: $data['coupon_code'] ?? null,
                distanceKm: isset($data['distance_km']) ? (float) $data['distance_km'] : null,
                deliveryZone: $data['delivery_zone'] ?? null,
                lockCoupon: false
            );
        } catch (ValidationException $e) {
            return $this->errorResponse(
                collect($e->errors())->flatten()->first() ?? 'Coupon is not valid.',
                $e->errors(),
                422
            );
        }

        $effectiveDelivery = max(0, round($deliveryFee - $promo['delivery_discount_amount'], 2));
        $total = max(0, round($originalSubtotal + $effectiveDelivery - $promo['discount_amount'], 2));

        return $this->successResponse([
            'original_subtotal' => $originalSubtotal,
            'item_discount_savings' => $itemDiscountSavings,
            'delivery_fee' => $deliveryFee,
            'effective_delivery_fee' => $effectiveDelivery,
            'applied_promotion_type' => $promo['applied_promotion_type'],
            'applied_label' => $promo['applied_label'],
            'applied_coupon_code' => $promo['coupon']?->code,
            'discount_amount' => $promo['discount_amount'],
            'delivery_discount_amount' => $promo['delivery_discount_amount'],
            'platform_discount_amount' => $promo['platform_discount_amount'],
            'restaurant_discount_amount' => $promo['restaurant_discount_amount'],
            'delivery_cost_covered_by' => $promo['delivery_cost_covered_by'],
            'total_amount' => $total,
            'note' => $promo['note'],
        ], 'Promotion preview calculated.');
    }
}
