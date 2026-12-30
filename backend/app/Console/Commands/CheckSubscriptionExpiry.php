<?php

namespace App\Console\Commands;

use App\Models\DriverProfile;
use App\Models\Package;
use App\Models\Restaurant;
use App\Services\OrderEmailService;
use Illuminate\Console\Command;

class CheckSubscriptionExpiry extends Command
{
    protected $signature = 'subscriptions:check-expiry';

    protected $description = 'Send renewal reminders and expire/downgrade overdue restaurant and rider subscriptions.';

    public function handle(): int
    {
        $basicRestaurant = Package::where('slug', 'restaurant-basic')->first();
        $basicRider = Package::where('slug', 'rider-basic')->first();

        $expiredRestaurants = 0;
        $remindedRestaurants = 0;

        $restaurants = Restaurant::with(['owner', 'package'])
            ->whereNotNull('subscription_ends_at')
            ->where('subscription_status', 'active')
            ->get();

        foreach ($restaurants as $restaurant) {
            if ($restaurant->subscription_ends_at->lt(today())) {
                $updates = ['subscription_status' => 'expired'];
                if ($basicRestaurant && $restaurant->package_id !== $basicRestaurant->id) {
                    $updates = [
                        'package_id' => $basicRestaurant->id,
                        'subscription_plan' => $basicRestaurant->slug,
                        'subscription_status' => 'active',
                        'subscription_ends_at' => null,
                        'commission_rate' => (float) $basicRestaurant->commission_rate,
                        'is_zero_commission' => (float) $basicRestaurant->commission_rate === 0.0,
                    ];
                }
                $oldPlan = $restaurant->package?->name ?? 'Subscription';
                $restaurant->update($updates);
                $expiredRestaurants++;

                if ($restaurant->owner && OrderEmailService::userWants($restaurant->owner, 'subscription_updates')) {
                    OrderEmailService::sendHtml(
                        $restaurant->owner->email,
                        "BiteBox Subscription Expired — {$restaurant->name}",
                        "<p>Assalam-o-Alaikum " . e($restaurant->owner->name) . ",</p>
                         <p>Your <strong>" . e($oldPlan) . "</strong> plan for <strong>" . e($restaurant->name) . "</strong> has expired and your account has been moved to the <strong>Basic</strong> plan. Renew anytime from BiteBox Packages.</p>"
                    );
                }
            } elseif ($restaurant->subscription_ends_at->isSameDay(today()->addDays(3))) {
                $remindedRestaurants++;
                if ($restaurant->owner && OrderEmailService::userWants($restaurant->owner, 'subscription_updates')) {
                    $planName = $restaurant->package?->name ?? 'Plan';
                    OrderEmailService::sendHtml(
                        $restaurant->owner->email,
                        "Renewal Reminder — {$planName} expires in 3 days",
                        "<p>Assalam-o-Alaikum " . e($restaurant->owner->name) . ",</p>
                         <p>Your <strong>" . e($planName) . "</strong> subscription for <strong>" . e($restaurant->name) . "</strong> expires on <strong>{$restaurant->subscription_ends_at->toDateString()}</strong>. Please submit a renewal request to keep your plan features active.</p>"
                    );
                }
            }
        }

        $expiredRiders = 0;
        $remindedRiders = 0;

        $profiles = DriverProfile::with(['user', 'package'])
            ->whereNotNull('package_id')
            ->whereNotNull('package_assigned_at')
            ->get();

        foreach ($profiles as $profile) {
            if (! $profile->package || (int) $profile->package->duration_days <= 0) {
                continue;
            }
            if ($basicRider && $profile->package_id === $basicRider->id) {
                continue;
            }

            $endsAt = $profile->subscriptionEndsAt();
            if (! $endsAt) {
                continue;
            }

            if ($endsAt->lt(now())) {
                $oldPlan = $profile->package->name;
                if ($basicRider) {
                    $profile->update([
                        'package_id' => $basicRider->id,
                        'package_assigned_at' => now(),
                    ]);
                }
                $expiredRiders++;

                if ($profile->user && OrderEmailService::userWants($profile->user, 'subscription_updates')) {
                    OrderEmailService::sendHtml(
                        $profile->user->email,
                        'BiteBox Rider Subscription Expired',
                        "<p>Assalam-o-Alaikum " . e($profile->user->name) . ",</p>
                         <p>Your <strong>" . e($oldPlan) . "</strong> rider plan has expired and your account has been moved to the <strong>Basic</strong> plan. Renew anytime in the BiteBox Rider App or website.</p>"
                    );
                }
            } elseif ($endsAt->isSameDay(now()->addDays(3))) {
                $remindedRiders++;
                if ($profile->user && OrderEmailService::userWants($profile->user, 'subscription_updates')) {
                    OrderEmailService::sendHtml(
                        $profile->user->email,
                        "Renewal Reminder — Rider {$profile->package->name} expires in 3 days",
                        "<p>Assalam-o-Alaikum " . e($profile->user->name) . ",</p>
                         <p>Your <strong>" . e($profile->package->name) . "</strong> rider plan expires on <strong>{$endsAt->toDateString()}</strong>. Please submit a renewal request to avoid downgrade to Basic.</p>"
                    );
                }
            }
        }

        $this->info("Expired: {$expiredRestaurants} restaurants, {$expiredRiders} riders. Reminded: {$remindedRestaurants} restaurants, {$remindedRiders} riders.");

        return self::SUCCESS;
    }
}
