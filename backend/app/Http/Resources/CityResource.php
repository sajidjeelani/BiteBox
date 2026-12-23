<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CityResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'region' => $this->region,
            'country_code' => $this->country_code,
            'latitude' => (float) $this->latitude,
            'longitude' => (float) $this->longitude,
            'default_delivery_fee' => (float) $this->default_delivery_fee,
            'per_km_delivery_fee' => (float) $this->per_km_delivery_fee,
            'max_delivery_radius_km' => (float) $this->max_delivery_radius_km,
            'currency_code' => $this->currency_code,
            'is_active' => (bool) $this->is_active,
        ];
    }
}
