<?php

namespace App\Http\Controllers\Api\V1\Vendor;

use App\Models\Coupon;
use App\Models\CouponUsage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class VendorCouponController extends BaseVendorController
{
    public function index(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $coupons = Coupon::where('restaurant_id', $restaurant->id)
            ->where('scope', 'restaurant')
            ->withCount(['usages as applied_usages_count' => fn ($q) => $q->where('status', 'applied')])
            ->latest('id')
            ->get();

        return $this->successResponse($coupons, 'Restaurant coupons retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $data = $this->validateCoupon($request);
        $data['code'] = strtoupper(trim($data['code']));
        $data['scope'] = 'restaurant';
        $data['restaurant_id'] = $restaurant->id;
        $data['created_by_user_id'] = $request->user()->id;
        $data['funding_source'] = 'restaurant';
        $data['is_active'] = $data['is_active'] ?? true; // Goes live immediately per confirmed policy

        if ($data['audience'] === 'all') {
            $data['target_user_ids'] = null;
        } else {
            $data['is_public'] = false;
        }

        $coupon = Coupon::create($data);

        return $this->successResponse($coupon, 'Coupon created and is now live!', 201);
    }

    public function update(Request $request, Coupon $coupon): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }
        if ((int) $coupon->restaurant_id !== (int) $restaurant->id || $coupon->scope !== 'restaurant') {
            return $this->errorResponse('Coupon does not belong to your restaurant.', null, 403);
        }

        $data = $this->validateCoupon($request, $coupon->id);
        $data['code'] = strtoupper(trim($data['code']));
        if ($data['audience'] === 'all') {
            $data['target_user_ids'] = null;
        } else {
            $data['is_public'] = false;
        }

        $coupon->update($data);

        return $this->successResponse($coupon->fresh(), 'Coupon updated.');
    }

    public function toggle(Request $request, Coupon $coupon): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }
        if ((int) $coupon->restaurant_id !== (int) $restaurant->id || $coupon->scope !== 'restaurant') {
            return $this->errorResponse('Coupon does not belong to your restaurant.', null, 403);
        }

        $coupon->update(['is_active' => ! $coupon->is_active]);

        return $this->successResponse($coupon, $coupon->is_active ? 'Coupon activated.' : 'Coupon deactivated.');
    }

    public function destroy(Request $request, Coupon $coupon): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }
        if ((int) $coupon->restaurant_id !== (int) $restaurant->id || $coupon->scope !== 'restaurant') {
            return $this->errorResponse('Coupon does not belong to your restaurant.', null, 403);
        }

        $coupon->delete();

        return $this->successResponse(null, 'Coupon deleted.');
    }

    public function usages(Request $request, Coupon $coupon): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }
        if ((int) $coupon->restaurant_id !== (int) $restaurant->id || $coupon->scope !== 'restaurant') {
            return $this->errorResponse('Coupon does not belong to your restaurant.', null, 403);
        }

        $usages = CouponUsage::with([
            'user:id,name,phone',
            'order:id,order_number,total_amount,status,placed_at',
        ])
            ->where('coupon_id', $coupon->id)
            ->latest('id')
            ->limit(150)
            ->get();

        return $this->successResponse([
            'coupon' => $coupon,
            'usages' => $usages,
        ], 'Coupon usage history retrieved.');
    }

    private function validateCoupon(Request $request, ?int $ignoreId = null): array
    {
        return $request->validate([
            'code' => [
                'required', 'string', 'max:40',
                Rule::unique('coupons', 'code')->ignore($ignoreId),
            ],
            'title' => 'required|string|max:120',
            'description' => 'nullable|string|max:500',
            'audience' => 'required|in:all,specific',
            'target_user_ids' => 'nullable|array',
            'target_user_ids.*' => 'integer|exists:users,id',
            'is_public' => 'boolean',
            'discount_type' => 'required|in:fixed,percentage',
            'discount_value' => 'required|numeric|min:0.01',
            'min_order_amount' => 'nullable|numeric|min:0',
            'max_discount_amount' => 'nullable|numeric|min:0',
            'usage_limit_total' => 'nullable|integer|min:1',
            'usage_limit_per_user' => 'nullable|integer|min:1',
            'starts_at' => 'nullable|date',
            'expires_at' => 'nullable|date|after_or_equal:starts_at',
            'is_active' => 'boolean',
        ]);
    }
}
