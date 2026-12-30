<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\FreeDeliveryOffer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminFreeDeliveryController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $offers = FreeDeliveryOffer::latest('id')->get();

        return $this->successResponse($offers, 'Free delivery offers retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $this->validateOffer($request);
        $data['created_by_user_id'] = $request->user()->id;

        if ($data['audience'] === 'all') {
            $data['target_user_ids'] = null;
        }
        if ($data['restaurant_scope'] === 'all') {
            $data['restaurant_ids'] = null;
        }

        $offer = FreeDeliveryOffer::create($data);

        return $this->successResponse($offer, 'Free delivery offer created.', 201);
    }

    public function update(Request $request, FreeDeliveryOffer $offer): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $this->validateOffer($request);
        if ($data['audience'] === 'all') {
            $data['target_user_ids'] = null;
        }
        if ($data['restaurant_scope'] === 'all') {
            $data['restaurant_ids'] = null;
        }

        $offer->update($data);

        return $this->successResponse($offer->fresh(), 'Free delivery offer updated.');
    }

    public function toggle(Request $request, FreeDeliveryOffer $offer): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $offer->update(['is_active' => ! $offer->is_active]);

        return $this->successResponse($offer, $offer->is_active ? 'Offer activated.' : 'Offer deactivated.');
    }

    public function destroy(Request $request, FreeDeliveryOffer $offer): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $offer->delete();

        return $this->successResponse(null, 'Free delivery offer deleted.');
    }

    private function validateOffer(Request $request): array
    {
        return $request->validate([
            'title' => 'required|string|max:140',
            'description' => 'nullable|string|max:500',
            'audience' => 'required|in:all,specific',
            'target_user_ids' => 'nullable|array',
            'target_user_ids.*' => 'integer|exists:users,id',
            'restaurant_scope' => 'required|in:all,selected',
            'restaurant_ids' => 'nullable|array',
            'restaurant_ids.*' => 'integer|exists:restaurants,id',
            'city_ids' => 'nullable|array',
            'city_ids.*' => 'integer|exists:cities,id',
            'delivery_zones' => 'nullable|array',
            'delivery_zones.*' => 'string|max:120',
            'min_order_amount' => 'nullable|numeric|min:0',
            'max_distance_km' => 'nullable|numeric|min:0',
            'usage_limit_total' => 'nullable|integer|min:1',
            'starts_at' => 'nullable|date',
            'expires_at' => 'nullable|date|after_or_equal:starts_at',
            'is_active' => 'boolean',
        ]);
    }
}
