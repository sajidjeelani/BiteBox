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
     * Match browser coordinates to the nearest active city.
     * Falls back to Sukkur (or the first active city) when outside range.
     */
    public function resolveCityByCoordinates(float $latitude, float $longitude): ?City
    {
        $activeCities = City::active()->get();

        if ($activeCities->isEmpty()) {
            return null;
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

        if ($nearestCity && $nearestDistance <= 50.0) {
            return $nearestCity;
        }

        return $activeCities->firstWhere('slug', 'sukkur') ?? $activeCities->first();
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
