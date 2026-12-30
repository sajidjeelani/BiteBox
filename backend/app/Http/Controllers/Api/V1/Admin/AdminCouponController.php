<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\Coupon;
use App\Models\CouponUsage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminCouponController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $coupons = Coupon::with(['restaurant:id,name', 'creator:id,name'])
            ->withCount(['usages as applied_usages_count' => fn ($q) => $q->where('status', 'applied')])
            ->latest('id')
            ->get();

        $stats = [
            'total_coupons' => $coupons->count(),
            'active_coupons' => $coupons->where('is_active', true)->count(),
            'total_uses' => (int) $coupons->sum('used_count'),
            'total_discount_given' => round((float) CouponUsage::where('status', 'applied')->sum('discount_amount'), 2),
        ];

        return $this->successResponse([
            'stats' => $stats,
            'coupons' => $coupons,
        ], 'Coupons retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $this->validateCoupon($request);
        $data['code'] = strtoupper(trim($data['code']));
        $data['created_by_user_id'] = $request->user()->id;
        $data['funding_source'] = $data['scope'] === 'restaurant'
            ? ($data['funding_source'] ?? 'platform')
            : 'platform';

        if ($data['scope'] === 'platform') {
            $data['restaurant_id'] = null;
        }
        if ($data['audience'] === 'all') {
            $data['target_user_ids'] = null;
        } else {
            $data['is_public'] = false;
        }

        $coupon = Coupon::create($data);

        return $this->successResponse($coupon->load('restaurant:id,name'), 'Coupon created successfully.', 201);
    }

    public function update(Request $request, Coupon $coupon): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $this->validateCoupon($request, $coupon->id);
        $data['code'] = strtoupper(trim($data['code']));
        if ($data['scope'] === 'platform') {
            $data['restaurant_id'] = null;
        }
        if ($data['audience'] === 'all') {
            $data['target_user_ids'] = null;
        } else {
            $data['is_public'] = false;
        }

        $coupon->update($data);

        return $this->successResponse($coupon->fresh()->load('restaurant:id,name'), 'Coupon updated successfully.');
    }

    public function toggle(Request $request, Coupon $coupon): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $coupon->update(['is_active' => ! $coupon->is_active]);

        return $this->successResponse($coupon, $coupon->is_active ? 'Coupon activated.' : 'Coupon deactivated.');
    }

    public function destroy(Request $request, Coupon $coupon): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $coupon->delete();

        return $this->successResponse(null, 'Coupon deleted.');
    }

    public function usages(Request $request, Coupon $coupon): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $usages = CouponUsage::with([
            'user:id,name,email,phone',
            'order:id,order_number,total_amount,status,placed_at',
            'restaurant:id,name',
        ])
            ->where('coupon_id', $coupon->id)
            ->latest('id')
            ->limit(200)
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
            'scope' => 'required|in:platform,restaurant',
            'restaurant_id' => 'nullable|required_if:scope,restaurant|integer|exists:restaurants,id',
            'funding_source' => 'nullable|in:platform,restaurant',
            'audience' => 'required|in:all,specific',
            'target_user_ids' => 'nullable|array',
            'target_user_ids.*' => 'integer|exists:users,id',
            'is_public' => 'boolean',
            'discount_type' => 'required|in:fixed,percentage,free_delivery',
            'discount_value' => 'nullable|numeric|min:0',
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
