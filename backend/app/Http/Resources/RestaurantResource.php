<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RestaurantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'city_id' => $this->city_id,
            'city' => new CityResource($this->whenLoaded('city')),
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'cuisine_type' => $this->cuisine_type,
            'phone' => $this->phone,
            'food_authority_license_no' => $this->food_authority_license_no,
            'logo_url' => $this->logo_url,
            'banner_url' => $this->banner_url,
            'commission_rate' => (float) $this->commission_rate,
            'is_zero_commission' => (bool) $this->is_zero_commission,
            'min_order_amount' => (float) $this->min_order_amount,
            'delivery_fee' => $this->effective_delivery_fee,
            'estimated_delivery_minutes' => (int) $this->estimated_delivery_minutes,
            'rating' => (float) $this->rating,
            'total_reviews' => (int) $this->total_reviews,
            'is_featured' => (bool) $this->is_featured,
            'is_open' => (bool) $this->is_open,
            'primary_branch' => new RestaurantBranchResource($this->whenLoaded('primaryBranch')),
            'menu_categories' => MenuCategoryResource::collection($this->whenLoaded('menuCategories')),
        ];
    }
}
