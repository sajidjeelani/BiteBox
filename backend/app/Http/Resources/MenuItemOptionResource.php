<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MenuItemOptionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'option_group_id' => $this->option_group_id,
            'name' => $this->name,
            'price_delta' => (float) $this->price_delta,
            'is_popular' => (bool) $this->is_popular,
            'is_available' => (bool) $this->is_available,
        ];
    }
}
