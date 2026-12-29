<?php

namespace App\Services;

use App\Models\City;
use Illuminate\Database\Eloquent\Collection;

class CityService
{
    public function listCities(bool $activeOnly = false): Collection
    {
        $query = City::query()->orderByDesc('is_active')->orderBy('name');

        if ($activeOnly) {
            $query->where('is_active', true);
        }

        return $query->get();
    }

    /**
     * Match browser coordinates to the nearest active city within service range.
     * Returns null when outside all active city coverage zones.
     */
    public function resolveCityByCoordinates(float $latitude, float $longitude): ?City
    {
        $match = $this->inspectCoordinates($latitude, $longitude);
        return $match['city'];
    }

    /**
     * Inspect coordinates against all active cities and report whether service is available.
     */
    public function inspectCoordinates(float $latitude, float $longitude): array
    {
        $activeCities = City::active()->get();

        if ($activeCities->isEmpty()) {
            return [
                'available' => false,
                'city' => null,
                'nearest_city' => null,
                'distance_km' => null,
            ];
        }

        $nearestCity = null;
        $nearestDistance = INF;

        foreach ($activeCities as $city) {
            $distanceKm = $this->haversineDistanceKm(
                $latitude,
                $longitude,
                (float) $city->latitude,
                (float) $city->longitude
            );

            if ($distanceKm < $nearestDistance) {
                $nearestDistance = $distanceKm;
                $nearestCity = $city;
            }
        }

        $allowedRadius = max(35.0, (float) ($nearestCity?->max_delivery_radius_km ?? 15.0) * 2.5);
        $isAvailable = $nearestCity && $nearestDistance <= $allowedRadius;

        return [
            'available' => (bool) $isAvailable,
            'city' => $isAvailable ? $nearestCity : null,
            'nearest_city' => $nearestCity,
            'distance_km' => is_finite($nearestDistance) ? round($nearestDistance, 1) : null,
        ];
    }

    public function getDefaultCity(): ?City
    {
        return City::active()->where('slug', 'sukkur')->first()
            ?? City::active()->first();
    }

    public function haversineDistanceKm(
        float $latFrom,
        float $lngFrom,
        float $latTo,
        float $lngTo
    ): float {
        $earthRadiusKm = 6371.0;

        $latDelta = deg2rad($latTo - $latFrom);
        $lngDelta = deg2rad($lngTo - $lngFrom);

        $a = sin($latDelta / 2) * sin($latDelta / 2) +
            cos(deg2rad($latFrom)) * cos(deg2rad($latTo)) *
            sin($lngDelta / 2) * sin($lngDelta / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return $earthRadiusKm * $c;
    }
}
