<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MenuItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $pricing = app(\App\Services\PromotionService::class)->computeItemPrice($this->resource);

        return [
            'id' => $this->id,
            'restaurant_id' => $this->restaurant_id,
            'menu_category_id' => $this->menu_category_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'price' => $pricing['original_price'],
            'discount_price' => $pricing['has_discount'] ? $pricing['effective_price'] : null,
            'effective_price' => $pricing['effective_price'],
            'discount_percent' => $pricing['discount_percent'],
            'has_discount' => $pricing['has_discount'],
            'image_url' => $this->image_url,
            'is_available' => (bool) $this->is_available,
            'is_featured' => (bool) $this->is_featured,
            'is_vegetarian' => (bool) $this->is_vegetarian,
            'option_groups' => MenuItemOptionGroupResource::collection($this->whenLoaded('optionGroups')),
        ];
    }
}
