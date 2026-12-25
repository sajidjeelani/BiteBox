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
            'email' => $this->email,
            'whatsapp' => $this->whatsapp,
            'website' => $this->website,
            'food_authority_license_no' => $this->food_authority_license_no,
            'logo_url' => $this->logo_url,
            'banner_url' => $this->banner_url,
            'commission_rate' => (float) $this->commission_rate,
            'is_zero_commission' => (bool) $this->is_zero_commission,
            'min_order_amount' => (float) $this->min_order_amount,
            'delivery_fee' => $this->effective_delivery_fee,
            'delivery_mode' => $this->delivery_mode ?? 'bitebox_delivery',
            'estimated_delivery_minutes' => (int) $this->estimated_delivery_minutes,
            'avg_prep_minutes' => (int) ($this->avg_prep_minutes ?? 25),
            'rating' => (float) $this->rating,
            'total_reviews' => (int) $this->total_reviews,
            'is_featured' => (bool) $this->is_featured,
            'is_open' => (bool) $this->is_open,
            'working_hours' => $this->working_hours ?? [],
            'allow_direct_payment' => (bool) $this->allow_direct_payment,
            'direct_payment_details' => $this->allow_direct_payment ? ($this->payment_settings ?? null) : null,
            'primary_branch' => new RestaurantBranchResource($this->whenLoaded('primaryBranch')),
            'menu_categories' => MenuCategoryResource::collection($this->whenLoaded('menuCategories')),
            'ads' => $this->whenLoaded('approvedAds', fn () => $this->approvedAds->map(fn ($ad) => [
                'id' => $ad->id,
                'title' => $ad->title,
                'subtitle' => $ad->subtitle,
                'badge_text' => $ad->badge_text,
                'cta_text' => $ad->cta_text,
                'image_url' => $ad->image_url,
            ])->values()),
        ];
    }
}
