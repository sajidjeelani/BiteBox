<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\DriverProfile;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Package;
use App\Models\Restaurant;
use App\Models\SubscriptionRequest;
use App\Services\OrderEmailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubscriptionController extends BaseApiController
{
    /**
     * Public list of active packages (filterable by target_type: restaurant | deliveryman).
     */
    public function packages(Request $request): JsonResponse
    {
        $targetType = $request->query('target_type');

        $query = Package::where('is_active', true)
            ->orderBy('target_type')
            ->orderBy('sort_order')
            ->orderBy('price');

        if (in_array($targetType, ['restaurant', 'deliveryman'], true)) {
            $query->where('target_type', $targetType);
        }

        $packages = $query->get()->map(fn (Package $p) => $this->formatPackage($p));

        return $this->successResponse($packages, 'Packages retrieved.');
    }

    /**
     * Submit a subscription request (supports both logged-in users and guest forms).
     */
    public function submitRequest(Request $request): JsonResponse
    {
        // Optionally resolve Sanctum user even on a public route
        $user = $request->user('sanctum');

        $data = $request->validate([
            'package_id' => 'required|integer|exists:packages,id',
            'applicant_name' => $user ? 'nullable|string|max:120' : 'required|string|max:120',
            'applicant_email' => $user ? 'nullable|email|max:160' : 'required|email|max:160',
            'applicant_phone' => $user ? 'nullable|string|max:40' : 'required|string|max:40',
            'business_name' => 'nullable|string|max:160',
            'city' => 'nullable|string|max:100',
            'notes' => 'nullable|string|max:1000',
        ]);

        $package = Package::findOrFail($data['package_id']);
        $restaurant = null;
        if ($user && $user->role === 'vendor') {
            $restaurant = Restaurant::where('owner_id', $user->id)->first();
        }

        $subRequest = SubscriptionRequest::create([
            'user_id' => $user?->id,
            'restaurant_id' => $restaurant?->id,
            'package_id' => $package->id,
            'target_type' => $package->target_type,
            'applicant_name' => trim($data['applicant_name'] ?? $user?->name ?? 'Applicant'),
            'applicant_email' => trim($data['applicant_email'] ?? $user?->email ?? ''),
            'applicant_phone' => trim($data['applicant_phone'] ?? $user?->phone ?? ''),
            'business_name' => $data['business_name'] ?? $restaurant?->name,
            'city' => $data['city'] ?? $user?->city?->name ?? 'Sukkur',
            'notes' => $data['notes'] ?? null,
            'status' => 'pending',
        ]);

        OrderEmailService::notifySubscriptionRequestSubmitted($subRequest);

        return $this->successResponse(
            $subRequest->load('package:id,name,slug,price,target_type,duration_days'),
            'Subscription request submitted to Admin for review.',
            201
        );
    }

    /**
     * Authenticated user's current active package, usage stats, and submitted requests.
     */
    public function mySubscription(Request $request): JsonResponse
    {
        $user = $request->user();
        $activePackage = null;
        $usage = [
            'orders_this_month' => 0,
            'menu_items_count' => 0,
        ];
        $subscriptionEndsAt = null;

        if ($user->role === 'vendor') {
            $restaurant = Restaurant::with('package')->where('owner_id', $user->id)->first();
            if ($restaurant) {
                $activePackage = $restaurant->package ? $this->formatPackage($restaurant->package) : null;
                $subscriptionEndsAt = $restaurant->subscription_ends_at?->toDateString();
                $usage['orders_this_month'] = Order::where('restaurant_id', $restaurant->id)
                    ->whereYear('created_at', now()->year)
                    ->whereMonth('created_at', now()->month)
                    ->count();
                $usage['menu_items_count'] = MenuItem::where('restaurant_id', $restaurant->id)->count();
            }
        } elseif ($user->role === 'rider') {
            $profile = DriverProfile::with('package')->where('user_id', $user->id)->first();
            if ($profile) {
                $activePackage = $profile->package ? $this->formatPackage($profile->package) : null;
                if ($profile->package && $profile->package_assigned_at && $profile->package->duration_days > 0) {
                    $subscriptionEndsAt = $profile->package_assigned_at
                        ->copy()
                        ->addDays($profile->package->duration_days)
                        ->toDateString();
                }
            }
            $usage['orders_this_month'] = Order::where('rider_id', $user->id)
                ->whereYear('created_at', now()->year)
                ->whereMonth('created_at', now()->month)
                ->count();
        }

        $requests = SubscriptionRequest::with('package:id,name,slug,price,target_type,duration_days')
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id);
                if ($user->email) {
                    $q->orWhere('applicant_email', $user->email);
                }
            })
            ->latest()
            ->get();

        return $this->successResponse([
            'active_package' => $activePackage,
            'subscription_ends_at' => $subscriptionEndsAt,
            'usage' => $usage,
            'requests' => $requests,
        ], 'Subscription details retrieved.');
    }

    private function formatPackage(Package $p): array
    {
        return [
            'id' => $p->id,
            'name' => $p->name,
            'slug' => $p->slug,
            'target_type' => $p->target_type,
            'price' => (float) $p->price,
            'duration_days' => (int) $p->duration_days,
            'commission_rate' => (float) $p->commission_rate,
            'max_orders' => $p->max_orders !== null ? (int) $p->max_orders : null,
            'max_menu_items' => $p->max_menu_items !== null ? (int) $p->max_menu_items : null,
            'web_portal_access' => (bool) $p->web_portal_access,
            'order_notifications' => (bool) $p->order_notifications,
            'cod_payout_label' => $p->cod_payout_label,
            'digital_payout_days' => (int) $p->digital_payout_days,
            'is_trial' => (bool) $p->is_trial,
            'description' => $p->description,
            'features' => is_array($p->features) ? $p->features : [],
            'sort_order' => (int) $p->sort_order,
        ];
    }
}
