<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'role' => $this->role,
            'avatar_url' => $this->avatar_url,
            'is_active' => (bool) $this->is_active,
            'is_online' => (bool) $this->is_online,
            'city_id' => $this->city_id,
            'city' => new CityResource($this->whenLoaded('city')),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
