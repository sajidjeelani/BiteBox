<?php

namespace App\Services;

use App\Models\DriverProfile;
use App\Models\Order;
use App\Models\Package;
use App\Models\Referral;
use App\Models\ReferralAuditLog;
use App\Models\ReferralSetting;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class ReferralService
{
    public function ensureUserReferralCode(User $user): string
    {
        if (! empty($user->referral_code)) {
            return $user->referral_code;
        }

        $prefix = match ($user->role) {
            'rider' => 'RDR',
            'vendor' => 'RST',
            'admin' => 'ADM',
            default => 'CST',
        };

        do {
            $code = $prefix . strtoupper(Str::random(6));
        } while (User::where('referral_code', $code)->exists());

        $user->update(['referral_code' => $code]);

        return $code;
    }

    public function ensureRestaurantReferralCode(Restaurant $restaurant): string
    {
        if (! empty($restaurant->referral_code)) {
            return $restaurant->referral_code;
        }

        do {
            $code = 'BIZ' . strtoupper(Str::random(6));
        } while (Restaurant::where('referral_code', $code)->exists());

        $restaurant->update(['referral_code' => $code]);

        return $code;
    }

    public function isTypeEnabled(string $type): bool
    {
        $settings = ReferralSetting::current();
        if (! $settings->is_enabled) {
            return false;
        }

        return match ($type) {
            'customer' => (bool) $settings->customer_enabled,
            'restaurant' => (bool) $settings->restaurant_enabled,
            'rider' => (bool) $settings->rider_enabled,
            default => false,
        };
    }

    public function resolveCode(string $code): ?array
    {
        $normalized = strtoupper(trim($code));
        if ($normalized === '') {
            return null;
        }

        $restaurant = Restaurant::where('referral_code', $normalized)->first();
        if ($restaurant) {
            return [
                'type' => 'restaurant',
                'code' => $normalized,
                'referrer_user_id' => $restaurant->owner_id,
                'referrer_restaurant_id' => $restaurant->id,
                'referrer_name' => $restaurant->name,
                'enabled' => $this->isTypeEnabled('restaurant'),
            ];
        }

        $user = User::where('referral_code', $normalized)->first();
        if ($user && in_array($user->role, ['customer', 'rider', 'vendor'], true)) {
            $type = $user->role === 'vendor' ? 'restaurant' : $user->role;
            $rest = $type === 'restaurant' ? Restaurant::where('owner_id', $user->id)->first() : null;

            return [
                'type' => $type,
                'code' => $normalized,
                'referrer_user_id' => $user->id,
                'referrer_restaurant_id' => $rest?->id,
                'referrer_name' => $rest?->name ?? $user->name,
                'enabled' => $this->isTypeEnabled($type),
            ];
        }

        return null;
    }

    /**
     * Associate a newly registered customer/rider with a same-type referrer.
     */
    public function attachUserReferral(User $newUser, ?string $rawCode, string $expectedType): ?Referral
    {
        if (! $rawCode || ! $this->isTypeEnabled($expectedType)) {
            return null;
        }

        $resolved = $this->resolveCode($rawCode);
        if (! $resolved || $resolved['type'] !== $expectedType) {
            return null;
        }

        // Prevent self-referral
        if ((int) $resolved['referrer_user_id'] === (int) $newUser->id) {
            return null;
        }

        // Prevent duplicate referral association
        if (Referral::where('referral_type', $expectedType)->where('referred_user_id', $newUser->id)->exists()) {
            return null;
        }

        $settings = ReferralSetting::current();
        $fraudFlags = [];
        $referrer = User::find($resolved['referrer_user_id']);
        if ($referrer && $newUser->phone && $referrer->phone && $newUser->phone === $referrer->phone) {
            $fraudFlags[] = 'matching_phone';
        }

        $referral = Referral::create([
            'referral_type' => $expectedType,
            'referral_code_used' => $resolved['code'],
            'referrer_user_id' => $resolved['referrer_user_id'],
            'referrer_restaurant_id' => $resolved['referrer_restaurant_id'],
            'referred_user_id' => $newUser->id,
            'status' => empty($fraudFlags) ? 'pending' : 'suspicious',
            'reward_type' => $expectedType === 'customer' ? 'discount_percent' : 'subscription_days',
            'reward_value' => $expectedType === 'customer'
                ? (float) $settings->customer_reward_percent
                : (float) ($expectedType === 'restaurant' ? $settings->restaurant_reward_days : $settings->rider_reward_days),
            'reward_status' => 'pending',
            'fraud_flags' => empty($fraudFlags) ? null : $fraudFlags,
        ]);

        $newUser->update(['referred_by_user_id' => $resolved['referrer_user_id']]);

        $this->log($referral->id, $newUser->id, 'referral_created', [
            'type' => $expectedType,
            'code' => $resolved['code'],
            'fraud_flags' => $fraudFlags,
        ]);

        return $referral;
    }

    /**
     * Associate a newly registered restaurant with a referring restaurant.
     */
    public function attachRestaurantReferral(Restaurant $newRestaurant, ?string $rawCode, ?int $actorId = null): ?Referral
    {
        if (! $rawCode || ! $this->isTypeEnabled('restaurant')) {
            return null;
        }

        $resolved = $this->resolveCode($rawCode);
        if (! $resolved || $resolved['type'] !== 'restaurant') {
            return null;
        }

        if ((int) ($resolved['referrer_restaurant_id'] ?? 0) === (int) $newRestaurant->id) {
            return null;
        }

        if ((int) $resolved['referrer_user_id'] === (int) $newRestaurant->owner_id) {
            return null;
        }

        if (Referral::where('referral_type', 'restaurant')->where('referred_restaurant_id', $newRestaurant->id)->exists()) {
            return null;
        }

        $settings = ReferralSetting::current();
        $referral = Referral::create([
            'referral_type' => 'restaurant',
            'referral_code_used' => $resolved['code'],
            'referrer_user_id' => $resolved['referrer_user_id'],
            'referrer_restaurant_id' => $resolved['referrer_restaurant_id'],
            'referred_user_id' => $newRestaurant->owner_id,
            'referred_restaurant_id' => $newRestaurant->id,
            'status' => 'pending',
            'reward_type' => 'subscription_days',
            'reward_value' => (float) $settings->restaurant_reward_days,
            'reward_status' => 'pending',
        ]);

        if ($resolved['referrer_restaurant_id']) {
            $newRestaurant->update(['referred_by_restaurant_id' => $resolved['referrer_restaurant_id']]);
        }

        $this->log($referral->id, $actorId ?? $newRestaurant->owner_id, 'referral_created', [
            'type' => 'restaurant',
            'code' => $resolved['code'],
            'referred_restaurant_id' => $newRestaurant->id,
        ]);

        return $referral;
    }

    /**
     * Triggered strictly when an order transitions to 'delivered'.
     * Processes Customer, Restaurant, and Rider referrals safely with DB locking + monthly cap.
     */
    public function handleOrderDelivered(Order $order): void
    {
        if ($order->status !== 'delivered') {
            return;
        }

        $settings = ReferralSetting::current();
        if (! $settings->is_enabled) {
            return;
        }

        DB::transaction(function () use ($order, $settings) {
            // 1. Customer referral (referred customer's first delivered order)
            if ($settings->customer_enabled && $order->customer_id) {
                $deliveredCount = Order::where('customer_id', $order->customer_id)
                    ->where('status', 'delivered')
                    ->count();
                if ($deliveredCount === 1) {
                    $ref = Referral::where('referral_type', 'customer')
                        ->where('referred_user_id', $order->customer_id)
                        ->where('status', 'pending')
                        ->lockForUpdate()
                        ->first();
                    if ($ref) {
                        $this->grantRewardIfUnderMonthlyCap($ref, $order, $settings);
                    }
                }
            }

            // 2. Restaurant referral (referred restaurant's first delivered order)
            if ($settings->restaurant_enabled && $order->restaurant_id) {
                $restDelivered = Order::where('restaurant_id', $order->restaurant_id)
                    ->where('status', 'delivered')
                    ->count();
                if ($restDelivered === 1) {
                    $ref = Referral::where('referral_type', 'restaurant')
                        ->where('referred_restaurant_id', $order->restaurant_id)
                        ->where('status', 'pending')
                        ->lockForUpdate()
                        ->first();
                    if ($ref) {
                        $this->grantRewardIfUnderMonthlyCap($ref, $order, $settings);
                    }
                }
            }

            // 3. Rider referral (referred rider's first delivered order)
            if ($settings->rider_enabled && $order->rider_id) {
                $riderDelivered = Order::where('rider_id', $order->rider_id)
                    ->where('status', 'delivered')
                    ->count();
                if ($riderDelivered === 1) {
                    $ref = Referral::where('referral_type', 'rider')
                        ->where('referred_user_id', $order->rider_id)
                        ->where('status', 'pending')
                        ->lockForUpdate()
                        ->first();
                    if ($ref) {
                        $this->grantRewardIfUnderMonthlyCap($ref, $order, $settings);
                    }
                }
            }
        });
    }

    private function grantRewardIfUnderMonthlyCap(Referral $ref, Order $order, ReferralSetting $settings): void
    {
        $monthlyRewarded = Referral::where('referrer_user_id', $ref->referrer_user_id)
            ->where('referral_type', $ref->referral_type)
            ->where('status', 'rewarded')
            ->whereYear('reward_granted_at', now()->year)
            ->whereMonth('reward_granted_at', now()->month)
            ->count();

        if ($monthlyRewarded >= (int) $settings->max_rewards_per_month) {
            $ref->update([
                'qualifying_order_id' => $order->id,
                'status' => 'rejected',
                'reward_status' => 'revoked',
                'admin_note' => "Monthly referral reward limit ({$settings->max_rewards_per_month}/month) reached.",
            ]);
            $this->log($ref->id, null, 'referral_cap_reached', [
                'order_id' => $order->id,
                'monthly_cap' => $settings->max_rewards_per_month,
            ]);
            return;
        }

        if ($ref->referral_type === 'customer') {
            $ref->update([
                'qualifying_order_id' => $order->id,
                'status' => 'rewarded',
                'reward_status' => 'available',
                'reward_granted_at' => now(),
            ]);
            $this->log($ref->id, null, 'reward_granted', [
                'type' => 'customer',
                'discount_percent' => (float) $ref->reward_value,
                'order_id' => $order->id,
            ]);
            $this->notifyRewardGranted(
                $ref->referrer,
                'BiteBox Referral Reward Unlocked!',
                'Your referred friend completed their first order. You have earned ' . ((float) $ref->reward_value) . '% off your next order!',
                ['type' => 'referral_reward', 'referral_id' => $ref->id]
            );
        } elseif ($ref->referral_type === 'restaurant') {
            $this->grantRestaurantDays($ref, (int) $ref->reward_value, $order->id);
        } elseif ($ref->referral_type === 'rider') {
            $this->grantRiderDays($ref, (int) $ref->reward_value, $order->id);
        }
    }

    public function grantRestaurantDays(Referral $ref, int $days, ?int $orderId = null): void
    {
        $rest = $ref->referrer_restaurant_id
            ? Restaurant::find($ref->referrer_restaurant_id)
            : Restaurant::where('owner_id', $ref->referrer_user_id)->first();

        if (! $rest) {
            return;
        }

        if ($rest->hasActiveSubscription() && $rest->subscription_ends_at) {
            $newEnd = $rest->subscription_ends_at->copy()->addDays($days);
            $rest->update(['subscription_ends_at' => $newEnd->toDateString()]);
            $actionNote = "Extended active subscription by {$days} days to {$newEnd->toDateString()}.";
        } else {
            $trialPkg = Package::where('target_type', 'restaurant')
                ->where('is_trial', true)
                ->where('is_active', true)
                ->first();
            $newEnd = today()->addDays($days);
            $rest->update([
                'package_id' => $trialPkg?->id ?? $rest->package_id,
                'subscription_plan' => $trialPkg?->slug ?? $rest->subscription_plan ?? 'trial',
                'subscription_status' => 'active',
                'subscription_ends_at' => $newEnd->toDateString(),
            ]);
            $actionNote = "Assigned {$days}-day Trial subscription until {$newEnd->toDateString()}.";
        }

        $ref->update([
            'qualifying_order_id' => $orderId ?? $ref->qualifying_order_id,
            'status' => 'rewarded',
            'reward_status' => 'used',
            'reward_granted_at' => now(),
            'reward_used_at' => now(),
            'admin_note' => $actionNote,
        ]);

        $this->log($ref->id, null, 'reward_granted', [
            'type' => 'restaurant',
            'restaurant_id' => $rest->id,
            'days' => $days,
            'note' => $actionNote,
        ]);

        $this->notifyRewardGranted(
            $ref->referrer,
            'BiteBox Restaurant Referral Reward!',
            $actionNote,
            ['type' => 'referral_reward', 'referral_id' => $ref->id, 'days' => $days]
        );
    }

    public function grantRiderDays(Referral $ref, int $days, ?int $orderId = null): void
    {
        $profile = DriverProfile::firstOrCreate(
            ['user_id' => $ref->referrer_user_id],
            ['full_name' => $ref->referrer?->name ?? 'Rider']
        );

        $currentEnd = $profile->subscriptionEndsAt();
        if ($currentEnd && $currentEnd->gte(now())) {
            $newEnd = $currentEnd->copy()->addDays($days);
            $profile->update(['subscription_ends_at' => $newEnd->toDateString()]);
            $actionNote = "Extended active rider subscription by {$days} days to {$newEnd->toDateString()}.";
        } else {
            $trialPkg = Package::where('target_type', 'driver')
                ->where('is_trial', true)
                ->where('is_active', true)
                ->first();
            $newEnd = today()->addDays($days);
            $profile->update([
                'package_id' => $trialPkg?->id ?? $profile->package_id,
                'package_assigned_at' => now(),
                'subscription_ends_at' => $newEnd->toDateString(),
            ]);
            $actionNote = "Assigned {$days}-day rider Trial subscription until {$newEnd->toDateString()}.";
        }

        $ref->update([
            'qualifying_order_id' => $orderId ?? $ref->qualifying_order_id,
            'status' => 'rewarded',
            'reward_status' => 'used',
            'reward_granted_at' => now(),
            'reward_used_at' => now(),
            'admin_note' => $actionNote,
        ]);

        $this->log($ref->id, null, 'reward_granted', [
            'type' => 'rider',
            'rider_user_id' => $ref->referrer_user_id,
            'days' => $days,
            'note' => $actionNote,
        ]);

        $this->notifyRewardGranted(
            $ref->referrer,
            'BiteBox Rider Referral Reward!',
            $actionNote,
            ['type' => 'referral_reward', 'referral_id' => $ref->id, 'days' => $days]
        );
    }

    public function getAvailableCustomerReward(User $customer): ?Referral
    {
        return Referral::where('referral_type', 'customer')
            ->where('referrer_user_id', $customer->id)
            ->where('status', 'rewarded')
            ->where('reward_status', 'available')
            ->oldest('reward_granted_at')
            ->first();
    }

    public function notifyRewardGranted(?User $user, string $title, string $message, array $data = []): void
    {
        if (! $user) {
            return;
        }

        ExpoPushService::sendToUser($user, $title, $message, $data);

        if (! empty($user->email)) {
            try {
                Mail::raw($message, function ($mail) use ($user, $title) {
                    $mail->to($user->email)->subject($title);
                });
            } catch (\Throwable $e) {
                Log::warning('Referral reward email failed', [
                    'user_id' => $user->id,
                    'error' => $e->getMessage(),
                ]);
            }
        }
    }

    public function log(?int $referralId, ?int $actorId, string $action, array $details = []): void
    {
        ReferralAuditLog::create([
            'referral_id' => $referralId,
            'actor_user_id' => $actorId,
            'action' => $action,
            'details' => $details,
            'ip_address' => request()?->ip(),
        ]);
    }
}
