<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\DriverProfile;
use App\Models\Restaurant;
use App\Models\SubscriptionRequest;
use App\Services\OrderEmailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminSubscriptionRequestController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        $query = SubscriptionRequest::with([
            'package:id,name,slug,price,target_type,duration_days,max_orders,max_menu_items',
            'user:id,name,email,phone,role',
            'restaurant:id,name,slug',
            'reviewer:id,name',
        ])->latest();

        if (in_array($request->query('status'), ['pending', 'approved', 'rejected'], true)) {
            $query->where('status', $request->query('status'));
        }

        if (in_array($request->query('target_type'), ['restaurant', 'deliveryman'], true)) {
            $query->where('target_type', $request->query('target_type'));
        }

        $counts = [
            'pending' => SubscriptionRequest::where('status', 'pending')->count(),
            'approved' => SubscriptionRequest::where('status', 'approved')->count(),
            'rejected' => SubscriptionRequest::where('status', 'rejected')->count(),
        ];

        return $this->successResponse([
            'requests' => $query->get(),
            'counts' => $counts,
        ], 'Subscription requests retrieved.');
    }

    public function review(Request $request, SubscriptionRequest $subscriptionRequest): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        $data = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected', 'pending'])],
            'admin_note' => 'nullable|string|max:1000',
        ]);

        $subscriptionRequest->update([
            'status' => $data['status'],
            'admin_note' => $data['admin_note'] ?? null,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        // If approved, automatically activate the requested package for existing accounts
        if ($data['status'] === 'approved') {
            $package = $subscriptionRequest->package;
            if ($package) {
                if ($package->target_type === 'restaurant') {
                    $restaurant = $subscriptionRequest->restaurant
                        ?: ($subscriptionRequest->user_id
                            ? Restaurant::where('owner_id', $subscriptionRequest->user_id)->first()
                            : null);

                    if ($restaurant) {
                        $restaurant->update([
                            'package_id' => $package->id,
                            'subscription_plan' => $package->slug,
                            'subscription_status' => 'active',
                            'subscription_ends_at' => $package->duration_days > 0
                                ? today()->addDays($package->duration_days)
                                : null,
                            'commission_rate' => (float) $package->commission_rate,
                            'is_zero_commission' => (float) $package->commission_rate === 0.0,
                        ]);
                    }
                } elseif ($package->target_type === 'deliveryman' && $subscriptionRequest->user_id) {
                    $profile = DriverProfile::firstOrCreate(
                        ['user_id' => $subscriptionRequest->user_id],
                        [
                            'full_name' => $subscriptionRequest->applicant_name,
                            'vehicle_type' => 'bike',
                        ]
                    );
                    $profile->update([
                        'package_id' => $package->id,
                        'package_assigned_at' => now(),
                    ]);
                }
            }
        }

        OrderEmailService::notifySubscriptionRequestReviewed($subscriptionRequest->fresh(['package', 'user']));

        return $this->successResponse(
            $subscriptionRequest->fresh(['package', 'user', 'restaurant', 'reviewer:id,name']),
            "Subscription request marked as {$data['status']}."
        );
    }
}
