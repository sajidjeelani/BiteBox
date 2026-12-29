<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Resources\CityResource;
use App\Models\City;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminCityController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $cities = City::withCount('restaurants')
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get()
            ->map(function (City $city) {
                return array_merge(
                    (new CityResource($city))->resolve(),
                    ['restaurants_count' => (int) $city->restaurants_count]
                );
            });

        return $this->successResponse($cities, 'Cities retrieved successfully.');
    }

    public function store(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'region' => 'nullable|string|max:120',
            'country_code' => 'nullable|string|size:2',
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'default_delivery_fee' => 'nullable|numeric|min:0|max:5000',
            'per_km_delivery_fee' => 'nullable|numeric|min:0|max:1000',
            'max_delivery_radius_km' => 'nullable|numeric|min:1|max:200',
            'currency_code' => 'nullable|string|size:3',
            'is_active' => 'sometimes|boolean',
        ]);

        $baseSlug = Str::slug($data['name']);
        $slug = $baseSlug;
        $counter = 1;
        while (City::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $counter++;
        }

        $city = City::create([
            'name' => trim($data['name']),
            'slug' => $slug,
            'region' => $data['region'] ?? 'Sindh',
            'country_code' => strtoupper($data['country_code'] ?? 'PK'),
            'latitude' => (float) $data['latitude'],
            'longitude' => (float) $data['longitude'],
            'default_delivery_fee' => (float) ($data['default_delivery_fee'] ?? 80),
            'per_km_delivery_fee' => (float) ($data['per_km_delivery_fee'] ?? 15),
            'max_delivery_radius_km' => (float) ($data['max_delivery_radius_km'] ?? 15),
            'currency_code' => strtoupper($data['currency_code'] ?? 'PKR'),
            'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true,
        ]);

        return $this->successResponse(
            array_merge((new CityResource($city))->resolve(), ['restaurants_count' => 0]),
            "City '{$city->name}' added successfully.",
            201
        );
    }

    public function update(Request $request, City $city): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $request->validate([
            'name' => 'sometimes|string|max:120',
            'region' => 'sometimes|nullable|string|max:120',
            'country_code' => 'sometimes|string|size:2',
            'latitude' => 'sometimes|numeric|between:-90,90',
            'longitude' => 'sometimes|numeric|between:-180,180',
            'default_delivery_fee' => 'sometimes|numeric|min:0|max:5000',
            'per_km_delivery_fee' => 'sometimes|numeric|min:0|max:1000',
            'max_delivery_radius_km' => 'sometimes|numeric|min:1|max:200',
            'currency_code' => 'sometimes|string|size:3',
            'is_active' => 'sometimes|boolean',
        ]);

        if (isset($data['name'])) {
            $data['name'] = trim($data['name']);
        }
        if (isset($data['country_code'])) {
            $data['country_code'] = strtoupper($data['country_code']);
        }
        if (isset($data['currency_code'])) {
            $data['currency_code'] = strtoupper($data['currency_code']);
        }

        $city->update($data);
        $city->loadCount('restaurants');

        return $this->successResponse(
            array_merge((new CityResource($city))->resolve(), ['restaurants_count' => (int) $city->restaurants_count]),
            "City '{$city->name}' updated successfully."
        );
    }

    public function destroy(Request $request, City $city): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        if ($city->restaurants()->exists() || $city->orders()->exists()) {
            return $this->errorResponse(
                "Cannot delete '{$city->name}' because it has linked restaurants or orders. Deactivate it instead.",
                null,
                422
            );
        }

        $name = $city->name;
        $city->delete();

        return $this->successResponse(null, "City '{$name}' deleted.");
    }
}
