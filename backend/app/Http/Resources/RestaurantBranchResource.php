<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RestaurantBranchResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'branch_name' => $this->branch_name,
            'address' => $this->address,
            'area' => $this->area,
            'phone' => $this->phone,
            'latitude' => $this->latitude !== null ? (float) $this->latitude : null,
            'longitude' => $this->longitude !== null ? (float) $this->longitude : null,
            'opens_at' => $this->opens_at,
            'closes_at' => $this->closes_at,
            'delivery_radius_km' => (float) $this->delivery_radius_km,
            'is_primary' => (bool) $this->is_primary,
            'is_open' => (bool) $this->is_open,
        ];
    }
}
