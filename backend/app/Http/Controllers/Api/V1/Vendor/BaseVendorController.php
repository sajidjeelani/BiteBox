<?php

namespace App\Http\Controllers\Api\V1\Vendor;

use App\Http\Controllers\Api\V1\BaseApiController;
use App\Models\Restaurant;
use Illuminate\Http\Request;

abstract class BaseVendorController extends BaseApiController
{
    /**
     * Resolve the active restaurant for the authenticated vendor (or admin with optional ?restaurant_id).
     */
    protected function resolveRestaurant(Request $request): ?Restaurant
    {
        $user = $request->user();
        if (! $user || ! $user->isVendor()) {
            return null;
        }

        return Restaurant::with(['city', 'primaryBranch', 'branches'])
            ->where('owner_id', $user->id)
            ->first();
    }

    protected function denyUnlessVendorOrAdmin(Request $request)
    {
        $user = $request->user();
        if (! $user || ! $user->isVendor()) {
            return $this->errorResponse(
                'Vendor account required. Admins should manage restaurants through the Super Admin portal.',
                null,
                403
            );
        }

        $restaurant = $this->resolveRestaurant($request);
        if (! $restaurant) {
            return $this->errorResponse(
                'No restaurant is assigned to this account. Restaurants can only be registered by a Super Admin.',
                null,
                404
            );
        }

        return $restaurant;
    }
}
