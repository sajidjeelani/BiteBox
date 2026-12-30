<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\City;
use App\Models\Restaurant;
use App\Models\RestaurantBranch;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminRestaurantController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        $restaurants = Restaurant::with([
            'city:id,name',
            'owner:id,name,email,phone',
            'primaryBranch',
            'package:id,name,slug,price,duration_days',
        ])
            ->withCount(['orders', 'menuItems'])
            ->latest()
            ->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'name' => $r->name,
                'slug' => $r->slug,
                'cuisine_type' => $r->cuisine_type,
                'phone' => $r->phone,
                'email' => $r->email,
                'city' => $r->city?->name,
                'city_id' => $r->city_id,
                'area' => $r->primaryBranch?->area,
                'address' => $r->primaryBranch?->address,
                'owner' => $r->owner,
                'delivery_mode' => $r->delivery_mode ?? 'bitebox_delivery',
                'commission_rate' => (float) $r->commission_rate,
                'is_zero_commission' => (bool) $r->is_zero_commission,
                'package_id' => $r->package_id,
                'package' => $r->package ? [
                    'id' => $r->package->id,
                    'name' => $r->package->name,
                    'slug' => $r->package->slug,
                    'price' => (float) $r->package->price,
                    'duration_days' => (int) $r->package->duration_days,
                ] : null,
                'subscription_plan' => $r->subscription_plan ?? 'free',
                'subscription_status' => $r->subscription_status ?? 'active',
                'subscription_ends_at' => $r->subscription_ends_at,
                'is_open' => (bool) $r->is_open,
                'is_active' => (bool) $r->is_active,
                'allow_direct_payment' => (bool) $r->allow_direct_payment,
                'payment_settings' => $r->payment_settings ?? [],
                'orders_count' => (int) $r->orders_count,
                'menu_items_count' => (int) $r->menu_items_count,
                'rating' => (float) $r->rating,
            ]);

        $cities = City::orderBy('name')->get(['id', 'name', 'slug']);

        return $this->successResponse([
            'restaurants' => $restaurants,
            'cities' => $cities,
        ], 'Restaurants retrieved.');
    }

    /**
     * Super Admin only: Register a brand-new restaurant + vendor owner login account.
     */
    public function store(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        $data = $request->validate([
            'name' => 'required|string|max:160',
            'cuisine_type' => 'nullable|string|max:120',
            'city_id' => 'required|integer|exists:cities,id',
            'phone' => 'required|string|max:30',
            'area' => 'nullable|string|max:120',
            'address' => 'required|string|max:255',
            'delivery_mode' => 'nullable|in:bitebox_delivery,own_delivery,both',
            'delivery_fee' => 'nullable|numeric|min:0',
            'subscription_plan' => 'nullable|in:free,starter,pro',
            'commission_rate' => 'nullable|numeric|min:0|max:50',
            // Owner account credentials
            'owner_name' => 'required|string|max:120',
            'owner_email' => 'required|email|unique:users,email',
            'owner_phone' => 'nullable|string|max:30',
            'owner_password' => 'required|string|min:6',
            'referral_code' => 'nullable|string|max:24',
        ]);

        $result = DB::transaction(function () use ($data) {
            $owner = User::create([
                'name' => $data['owner_name'],
                'email' => $data['owner_email'],
                'phone' => $data['owner_phone'] ?? $data['phone'],
                'role' => 'vendor',
                'city_id' => $data['city_id'],
                'is_active' => true,
                'password' => Hash::make($data['owner_password']),
            ]);

            $commission = (float) ($data['commission_rate'] ?? 0);
            $plan = $data['subscription_plan'] ?? 'free';

            $restaurant = Restaurant::create([
                'owner_id' => $owner->id,
                'city_id' => $data['city_id'],
                'name' => $data['name'],
                'slug' => Str::slug($data['name']) . '-' . Str::random(4),
                'cuisine_type' => $data['cuisine_type'] ?? 'Fast Food',
                'phone' => $data['phone'],
                'email' => $data['owner_email'],
                'whatsapp' => $data['phone'],
                'commission_rate' => $commission,
                'is_zero_commission' => $commission == 0.0,
                'subscription_plan' => $plan,
                'subscription_status' => 'active',
                'subscription_ends_at' => $plan !== 'free' ? today()->addDays(30) : null,
                'delivery_mode' => $data['delivery_mode'] ?? 'bitebox_delivery',
                'delivery_fee' => $data['delivery_fee'] ?? 80,
                'estimated_delivery_minutes' => 30,
                'is_open' => true,
                'is_active' => true,
            ]);

            RestaurantBranch::create([
                'restaurant_id' => $restaurant->id,
                'city_id' => $data['city_id'],
                'branch_name' => 'Main Branch',
                'address' => $data['address'],
                'area' => $data['area'] ?? 'Main City',
                'phone' => $data['phone'],
                'opens_at' => '12:00',
                'closes_at' => '23:30',
                'is_primary' => true,
                'is_open' => true,
                'is_active' => true,
            ]);

            $refService = app(\App\Services\ReferralService::class);
            $refService->ensureUserReferralCode($owner);
            $refService->ensureRestaurantReferralCode($restaurant);
            if (! empty($data['referral_code'])) {
                $refService->attachRestaurantReferral($restaurant, $data['referral_code'], auth()->id());
            }

            return $restaurant->fresh()->load(['city:id,name', 'owner:id,name,email,phone', 'primaryBranch']);
        });

        return $this->successResponse($result, 'Restaurant and vendor account registered successfully.', 201);
    }

    public function update(Request $request, Restaurant $restaurant): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        $data = $request->validate([
            'is_active' => 'sometimes|boolean',
            'is_open' => 'sometimes|boolean',
            'package_id' => 'sometimes|nullable|integer|exists:packages,id',
            'subscription_plan' => 'sometimes|string|max:140',
            'subscription_status' => 'sometimes|in:active,paused,expired',
            'commission_rate' => 'sometimes|numeric|min:0|max:50',
            'delivery_mode' => 'sometimes|in:bitebox_delivery,own_delivery,both',
            'allow_direct_payment' => 'sometimes|boolean',
            'payment_settings' => 'sometimes|array',
        ]);

        if (isset($data['payment_settings'])) {
            $data['payment_settings'] = array_merge($restaurant->payment_settings ?? [], $data['payment_settings']);
        }

        if (! empty($data['package_id'])) {
            $pkg = \App\Models\Package::where('id', $data['package_id'])
                ->where('target_type', 'restaurant')
                ->first();
            if ($pkg) {
                $data['subscription_plan'] = $pkg->slug;
                $data['subscription_status'] = 'active';
                $data['subscription_ends_at'] = $pkg->duration_days > 0 ? today()->addDays($pkg->duration_days) : null;
                $data['commission_rate'] = (float) $pkg->commission_rate;
            }
        }

        if (isset($data['commission_rate'])) {
            $data['is_zero_commission'] = (float) $data['commission_rate'] === 0.0;
        }

        $restaurant->update($data);

        return $this->successResponse($restaurant->fresh()->load('package:id,name,slug,price,duration_days'), 'Restaurant updated successfully.');
    }
}
