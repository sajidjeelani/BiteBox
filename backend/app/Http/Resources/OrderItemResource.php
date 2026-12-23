<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'menu_item_id' => $this->menu_item_id,
            'item_name' => $this->item_name,
            'unit_price' => (float) $this->unit_price,
            'quantity' => (int) $this->quantity,
            'total_price' => (float) $this->total_price,
            'special_instructions' => $this->special_instructions,
        ];
    }
}
