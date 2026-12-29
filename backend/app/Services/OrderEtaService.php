<?php

namespace App\Services;

use App\Models\Order;
use Carbon\Carbon;

class OrderEtaService
{
    private const ROAD_WINDING_FACTOR = 1.3;
    private const AVG_BIKE_SPEED_KMH = 22.0;
    private const LIVE_GPS_FRESH_MINUTES = 10;

    /**
     * Calculate a free Haversine + order-stage ETA for an active order.
     * Never exposes raw latitude/longitude coordinates in the output.
     */
    public static function calculate(Order $order): ?array
    {
        if (in_array($order->status, ['delivered', 'cancelled'], true)) {
            return null;
        }

        $now = Carbon::now();
        $custLat = $order->delivery_latitude;
        $custLng = $order->delivery_longitude;

        $rider = $order->relationLoaded('rider') ? $order->rider : null;
        $hasFreshRiderGps = $rider
            && $rider->current_latitude !== null
            && $rider->current_longitude !== null
            && $rider->location_updated_at !== null
            && Carbon::parse($rider->location_updated_at)->diffInMinutes($now) <= self::LIVE_GPS_FRESH_MINUTES;

        $branch = null;
        if ($order->relationLoaded('branch') && $order->branch) {
            $branch = $order->branch;
        } elseif ($order->relationLoaded('restaurant') && $order->restaurant?->relationLoaded('primaryBranch')) {
            $branch = $order->restaurant->primaryBranch;
        }

        $restLat = $branch?->latitude ?? null;
        $restLng = $branch?->longitude ?? null;

        $isLiveGps = false;
        $distanceKm = null;
        $travelMins = 18; // Sensible fallback for Sukkur city if coordinates are missing

        if ($order->status === 'out_for_delivery' && $hasFreshRiderGps && $custLat !== null && $custLng !== null) {
            $distanceKm = self::haversineKm(
                (float) $rider->current_latitude,
                (float) $rider->current_longitude,
                (float) $custLat,
                (float) $custLng
            ) * self::ROAD_WINDING_FACTOR;
            $travelMins = max(2, (int) ceil(($distanceKm / self::AVG_BIKE_SPEED_KMH) * 60));
            $isLiveGps = true;
        } elseif ($restLat !== null && $restLng !== null && $custLat !== null && $custLng !== null) {
            $distanceKm = self::haversineKm(
                (float) $restLat,
                (float) $restLng,
                (float) $custLat,
                (float) $custLng
            ) * self::ROAD_WINDING_FACTOR;
            $travelMins = max(5, (int) ceil(($distanceKm / self::AVG_BIKE_SPEED_KMH) * 60));
        }

        $prepMins = (int) (
            $order->estimated_prep_minutes
            ?? ($order->relationLoaded('restaurant') ? $order->restaurant?->avg_prep_minutes : null)
            ?? 20
        );
        if ($prepMins <= 0) {
            $prepMins = 20;
        }

        switch ($order->status) {
            case 'out_for_delivery':
                if ($isLiveGps) {
                    $remainingMins = $travelMins;
                } else {
                    $start = $order->pickup_time ? Carbon::parse($order->pickup_time) : $now;
                    $elapsed = max(0, (int) $start->diffInMinutes($now));
                    $remainingMins = max(3, $travelMins - $elapsed);
                }
                break;

            case 'ready_for_pickup':
                $remainingMins = 5 + $travelMins;
                break;

            case 'preparing':
                $placed = $order->placed_at ? Carbon::parse($order->placed_at) : $now;
                $elapsed = max(0, (int) $placed->diffInMinutes($now));
                $remainingPrep = max(5, $prepMins - $elapsed);
                $remainingMins = $remainingPrep + 3 + $travelMins;
                break;

            default: // pending, ordered, confirmed
                $remainingMins = $prepMins + 5 + $travelMins;
                break;
        }

        $etaAt = $now->copy()->addMinutes($remainingMins);
        $etaLocal = $etaAt->copy()->setTimezone('Asia/Karachi');
        $label = $remainingMins <= 2
            ? 'arriving soon'
            : ($remainingMins === 1 ? 'in 1 minute' : "in {$remainingMins} minutes");

        return [
            'minutes' => $remainingMins,
            'label' => $label,
            'eta_time' => $etaLocal->format('g:i A'),
            'eta_at' => $etaLocal->toIso8601String(),
            'distance_km' => $distanceKm !== null ? round($distanceKm, 1) : null,
            'is_live' => $isLiveGps,
            'source' => $isLiveGps ? 'live_gps' : 'estimated',
        ];
    }

    private static function haversineKm(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earthRadiusKm = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon / 2) ** 2;

        return $earthRadiusKm * (2 * atan2(sqrt($a), sqrt(1 - $a)));
    }
}
