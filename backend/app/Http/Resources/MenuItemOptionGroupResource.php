<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MenuItemOptionGroupResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'selection_type' => $this->selection_type,
            'is_required' => (bool) $this->is_required,
            'min_selections' => (int) $this->min_selections,
            'max_selections' => (int) $this->max_selections,
            'options' => MenuItemOptionResource::collection($this->whenLoaded('options')),
        ];
    }
}
