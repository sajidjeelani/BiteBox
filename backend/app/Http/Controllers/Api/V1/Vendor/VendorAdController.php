<?php

namespace App\Http\Controllers\Api\V1\Vendor;

use App\Models\RestaurantAd;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VendorAdController extends BaseVendorController
{
    public function index(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $ads = RestaurantAd::where('restaurant_id', $restaurant->id)
            ->latest()
            ->get()
            ->map(fn ($ad) => $this->formatAd($ad));

        return $this->successResponse($ads, 'Advertisements retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $data = $request->validate([
            'title' => 'required|string|max:160',
            'subtitle' => 'nullable|string|max:255',
            'badge_text' => 'nullable|string|max:60',
            'cta_text' => 'nullable|string|max:60',
            'image_url' => 'nullable|string|max:500',
            'starts_at' => 'nullable|date',
            'ends_at' => 'nullable|date|after_or_equal:starts_at',
        ]);

        // Always starts pending Super Admin approval
        $ad = RestaurantAd::create(array_merge($data, [
            'restaurant_id' => $restaurant->id,
            'status' => 'pending',
            'is_active' => true,
        ]));

        return $this->successResponse(
            $this->formatAd($ad),
            'Advertisement submitted for Super Admin approval.',
            201
        );
    }

    public function update(Request $request, RestaurantAd $ad): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $ad->restaurant_id !== (int) $restaurant->id) {
            return $this->errorResponse('Advertisement does not belong to your restaurant.', null, 403);
        }

        $data = $request->validate([
            'title' => 'required|string|max:160',
            'subtitle' => 'nullable|string|max:255',
            'badge_text' => 'nullable|string|max:60',
            'cta_text' => 'nullable|string|max:60',
            'image_url' => 'nullable|string|max:500',
            'starts_at' => 'nullable|date',
            'ends_at' => 'nullable|date|after_or_equal:starts_at',
        ]);

        // Content edits require fresh Super Admin approval
        $ad->update(array_merge($data, [
            'status' => 'pending',
            'admin_note' => null,
            'approved_at' => null,
            'approved_by' => null,
        ]));

        return $this->successResponse(
            $this->formatAd($ad),
            'Advertisement updated and resubmitted for Super Admin approval.'
        );
    }

    public function toggle(Request $request, RestaurantAd $ad): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $ad->restaurant_id !== (int) $restaurant->id) {
            return $this->errorResponse('Advertisement does not belong to your restaurant.', null, 403);
        }

        $ad->update(['is_active' => ! $ad->is_active]);

        return $this->successResponse(
            $this->formatAd($ad),
            $ad->is_active ? 'Advertisement enabled.' : 'Advertisement paused.'
        );
    }

    public function destroy(Request $request, RestaurantAd $ad): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $ad->restaurant_id !== (int) $restaurant->id) {
            return $this->errorResponse('Advertisement does not belong to your restaurant.', null, 403);
        }

        $ad->delete();

        return $this->successResponse(null, 'Advertisement deleted.');
    }

    private function formatAd(RestaurantAd $ad): array
    {
        return [
            'id' => $ad->id,
            'title' => $ad->title,
            'subtitle' => $ad->subtitle,
            'badge_text' => $ad->badge_text,
            'cta_text' => $ad->cta_text,
            'image_url' => $ad->image_url,
            'starts_at' => $ad->starts_at?->format('Y-m-d'),
            'ends_at' => $ad->ends_at?->format('Y-m-d'),
            'status' => $ad->status,
            'admin_note' => $ad->admin_note,
            'is_active' => (bool) $ad->is_active,
            'approved_at' => $ad->approved_at?->toIso8601String(),
            'created_at' => $ad->created_at?->toIso8601String(),
        ];
    }
}
