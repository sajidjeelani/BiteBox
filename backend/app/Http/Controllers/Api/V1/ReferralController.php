<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Referral;
use App\Models\ReferralSetting;
use App\Models\Restaurant;
use App\Services\ReferralService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReferralController extends BaseApiController
{
    public function publicInfo(): JsonResponse
    {
        $settings = ReferralSetting::current();

        return $this->successResponse([
            'is_enabled' => (bool) $settings->is_enabled,
            'customer_enabled' => (bool) $settings->customer_enabled,
            'restaurant_enabled' => (bool) $settings->restaurant_enabled,
            'rider_enabled' => (bool) $settings->rider_enabled,
            'customer_reward_percent' => (float) $settings->customer_reward_percent,
            'restaurant_reward_days' => (int) $settings->restaurant_reward_days,
            'rider_reward_days' => (int) $settings->rider_reward_days,
            'max_rewards_per_month' => (int) $settings->max_rewards_per_month,
            'terms_and_conditions' => $settings->terms_and_conditions,
        ], 'Referral program info retrieved.');
    }

    public function resolveCode(string $code, ReferralService $service): JsonResponse
    {
        $resolved = $service->resolveCode($code);
        if (! $resolved) {
            return $this->errorResponse('Invalid referral code.', null, 404);
        }

        if (! $resolved['enabled']) {
            return $this->errorResponse('The referral program for this account type is currently paused.', $resolved, 422);
        }

        $redirectPath = match ($resolved['type']) {
            'rider' => '/become-a-rider?ref=' . urlencode($resolved['code']),
            'restaurant' => '/packages?ref=' . urlencode($resolved['code']),
            default => '/login?mode=register&ref=' . urlencode($resolved['code']),
        };

        return $this->successResponse(array_merge($resolved, [
            'redirect_path' => $redirectPath,
        ]), 'Referral code verified.');
    }

    public function dashboard(Request $request, ReferralService $service): JsonResponse
    {
        $user = $request->user();
        $settings = ReferralSetting::current();
        $type = $request->query('type');

        if (! in_array($type, ['customer', 'restaurant', 'rider'], true)) {
            $type = match ($user->role) {
                'vendor' => 'restaurant',
                'rider' => 'rider',
                default => 'customer',
            };
        }

        $restaurant = null;
        if ($type === 'restaurant') {
            $restaurant = Restaurant::where('owner_id', $user->id)->first();
            $code = $restaurant
                ? $service->ensureRestaurantReferralCode($restaurant)
                : $service->ensureUserReferralCode($user);
        } else {
            $code = $service->ensureUserReferralCode($user);
        }

        $baseUrl = rtrim((string) config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:5173')), '/');
        $referralUrl = "{$baseUrl}/ref/{$code}";

        $query = Referral::with([
            'referredUser:id,name,created_at',
            'referredRestaurant:id,name,created_at',
            'qualifyingOrder:id,order_number,status,delivered_at',
            'appliedOrder:id,order_number',
        ])
            ->where('referral_type', $type)
            ->where('referrer_user_id', $user->id)
            ->latest('id');

        if ($type === 'restaurant' && $restaurant) {
            $query->orWhere(function ($q) use ($restaurant) {
                $q->where('referral_type', 'restaurant')
                    ->where('referrer_restaurant_id', $restaurant->id);
            });
        }

        $referrals = $query->get();

        $monthlyUsed = $referrals->filter(fn ($r) => $r->status === 'rewarded'
            && $r->reward_granted_at
            && $r->reward_granted_at->isSameMonth(now()))->count();

        $stats = [
            'total' => $referrals->count(),
            'pending' => $referrals->where('status', 'pending')->count(),
            'successful' => $referrals->where('status', 'rewarded')->count(),
            'rejected' => $referrals->whereIn('status', ['rejected', 'revoked', 'suspicious'])->count(),
            'available_rewards' => $referrals->where('status', 'rewarded')->where('reward_status', 'available')->count(),
            'used_rewards' => $referrals->where('status', 'rewarded')->where('reward_status', 'used')->count(),
            'extra_subscription_days' => $type === 'customer'
                ? 0
                : (int) $referrals->where('status', 'rewarded')->sum('reward_value'),
            'monthly_rewards_earned' => $monthlyUsed,
            'monthly_limit' => (int) $settings->max_rewards_per_month,
        ];

        return $this->successResponse([
            'type' => $type,
            'enabled' => $service->isTypeEnabled($type),
            'referral_code' => $code,
            'referral_url' => $referralUrl,
            'reward_rule' => $type === 'customer'
                ? [
                    'kind' => 'discount_percent',
                    'value' => (float) $settings->customer_reward_percent,
                    'label' => ((float) $settings->customer_reward_percent) . '% off next order (one-time)',
                ]
                : [
                    'kind' => 'subscription_days',
                    'value' => (int) ($type === 'restaurant' ? $settings->restaurant_reward_days : $settings->rider_reward_days),
                    'label' => ($type === 'restaurant' ? $settings->restaurant_reward_days : $settings->rider_reward_days) . ' free subscription days',
                ],
            'stats' => $stats,
            'referrals' => $referrals->map(fn (Referral $r) => [
                'id' => $r->id,
                'referral_type' => $r->referral_type,
                'referred_name' => $r->referredRestaurant?->name ?? $r->referredUser?->name ?? 'New Member',
                'status' => $r->status,
                'reward_type' => $r->reward_type,
                'reward_value' => (float) $r->reward_value,
                'reward_status' => $r->reward_status,
                'qualifying_order_number' => $r->qualifyingOrder?->order_number,
                'applied_order_number' => $r->appliedOrder?->order_number,
                'reward_granted_at' => $r->reward_granted_at?->toIso8601String(),
                'reward_used_at' => $r->reward_used_at?->toIso8601String(),
                'admin_note' => $r->admin_note,
                'created_at' => $r->created_at?->toIso8601String(),
            ])->values(),
            'terms_and_conditions' => $settings->terms_and_conditions,
        ], 'Referral dashboard retrieved.');
    }
}
