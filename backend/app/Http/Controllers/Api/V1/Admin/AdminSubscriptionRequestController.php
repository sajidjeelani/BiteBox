<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\DriverProfile;
use App\Models\Package;
use App\Models\Restaurant;
use App\Models\SubscriptionRequest;
use App\Services\OrderEmailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminSubscriptionRequestController extends BaseAdminController
{
    private function canReview(Request $request, ?string $targetType = null): bool
    {
        $user = $request->user();
        if (! $user || ! $user->isAdmin()) {
            return false;
        }
        if ($targetType === 'deliveryman') {
            return $user->hasPermission('drivers');
        }
        if ($targetType === 'restaurant') {
            return $user->hasPermission('restaurants');
        }
        return $user->hasPermission('restaurants') || $user->hasPermission('drivers');
    }

    public function index(Request $request): JsonResponse
    {
        if (! $this->canReview($request, $request->query('target_type'))) {
            return $this->errorResponse('Forbidden: Missing permission to view subscription requests.', null, 403);
        }

        $query = SubscriptionRequest::with([
            'package:id,name,slug,price,target_type,duration_days,max_orders,max_menu_items,requires_cnic',
            'user:id,name,email,phone,role',
            'restaurant:id,name,slug',
            'reviewer:id,name',
        ])->latest();

        $user = $request->user();
        if (! $user->hasPermission('restaurants') && $user->hasPermission('drivers')) {
            $query->where('target_type', 'deliveryman');
        } elseif ($user->hasPermission('restaurants') && ! $user->hasPermission('drivers')) {
            $query->where('target_type', 'restaurant');
        }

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
        if (! $this->canReview($request, $subscriptionRequest->target_type)) {
            return $this->errorResponse('Forbidden: Missing permission to review this subscription request.', null, 403);
        }

        $data = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected', 'pending'])],
            'payment_status' => ['sometimes', Rule::in(['unpaid', 'pending', 'paid', 'failed'])],
            'payment_reference' => 'sometimes|nullable|string|max:120',
            'user_id' => 'sometimes|nullable|integer|exists:users,id',
            'restaurant_id' => 'sometimes|nullable|integer|exists:restaurants,id',
            'admin_note' => 'nullable|string|max:1000',
        ]);

        // H3: Prevent accidentally re-approving an already approved request (which would reset expiry)
        if ($data['status'] === 'approved' && $subscriptionRequest->status === 'approved') {
            return $this->errorResponse(
                'This subscription request has already been approved.',
                ['already_approved' => true],
                422
            );
        }

        $userId = $data['user_id'] ?? $subscriptionRequest->user_id;
        $restaurantId = $data['restaurant_id'] ?? $subscriptionRequest->restaurant_id;

        // H4: Refuse silent approval when no account/restaurant is linked
        if ($data['status'] === 'approved') {
            $package = $subscriptionRequest->package;
            if ($package && $package->target_type === 'restaurant') {
                $restaurant = $restaurantId
                    ? Restaurant::find($restaurantId)
                    : ($userId ? Restaurant::where('owner_id', $userId)->first() : null);
                if (! $restaurant) {
                    return $this->errorResponse(
                        'Cannot activate: this guest request is not linked to a restaurant account yet. Register/link the restaurant first, then approve.',
                        ['account_unlinked' => true],
                        422
                    );
                }
                $restaurantId = $restaurant->id;
            } elseif ($package && $package->target_type === 'deliveryman' && ! $userId) {
                return $this->errorResponse(
                    'Cannot activate: this guest request is not linked to a rider account yet. Register/link the rider first, then approve.',
                    ['account_unlinked' => true],
                    422
                );
            }
        }

        $subscriptionRequest->update([
            'user_id' => $userId,
            'restaurant_id' => $restaurantId,
            'status' => $data['status'],
            'payment_status' => $data['payment_status'] ?? ($data['status'] === 'approved' ? 'paid' : $subscriptionRequest->payment_status),
            'payment_reference' => array_key_exists('payment_reference', $data) ? $data['payment_reference'] : $subscriptionRequest->payment_reference,
            'admin_note' => $data['admin_note'] ?? null,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        // Apply package activation or cancellation downgrade on approval
        if ($data['status'] === 'approved') {
            $package = $subscriptionRequest->package;
            if ($subscriptionRequest->request_type === 'cancellation') {
                if ($subscriptionRequest->target_type === 'restaurant' && $restaurantId) {
                    $basic = Package::where('slug', 'restaurant-basic')->first();
                    Restaurant::where('id', $restaurantId)->update([
                        'package_id' => $basic?->id,
                        'subscription_plan' => $basic?->slug ?? 'restaurant-basic',
                        'subscription_status' => 'active',
                        'subscription_ends_at' => null,
                    ]);
                } elseif ($subscriptionRequest->target_type === 'deliveryman' && $userId) {
                    $basic = Package::where('slug', 'rider-basic')->first();
                    DriverProfile::where('user_id', $userId)->update([
                        'package_id' => $basic?->id,
                        'package_assigned_at' => now(),
                    ]);
                }
            } elseif ($package) {
                if ($package->target_type === 'restaurant' && $restaurantId) {
                    $restaurant = Restaurant::find($restaurantId);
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
                } elseif ($package->target_type === 'deliveryman' && $userId) {
                    $profile = DriverProfile::firstOrCreate(
                        ['user_id' => $userId],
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
