<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'status' => $this->status,
            'driver_status' => $this->driver_status,
            'driver_status_label' => $this->driver_status
                ? (\App\Models\Order::DRIVER_STATUS_LABELS[$this->driver_status] ?? ucfirst(str_replace('_', ' ', $this->driver_status)))
                : null,
            'driver_status_updated_at' => $this->driver_status_updated_at?->toISOString(),
            'payment_method' => $this->payment_method,
            'payment_status' => $this->payment_status,
            'restaurant_id' => $this->restaurant_id,
            'restaurant' => new RestaurantResource($this->whenLoaded('restaurant')),
            'city' => new CityResource($this->whenLoaded('city')),
            'delivery_recipient_name' => $this->delivery_recipient_name,
            'delivery_phone' => $this->delivery_phone,
            'delivery_address' => $this->delivery_address,
            'delivery_area' => $this->delivery_area,
            'delivery_landmark' => $this->delivery_landmark,
            'delivery_latitude' => $this->delivery_latitude !== null ? (float) $this->delivery_latitude : null,
            'delivery_longitude' => $this->delivery_longitude !== null ? (float) $this->delivery_longitude : null,
            'subtotal' => (float) $this->subtotal,
            'delivery_fee' => (float) $this->delivery_fee,
            'discount_amount' => (float) $this->discount_amount,
            'applied_coupon_code' => $this->applied_coupon_code,
            'applied_promotion_type' => $this->applied_promotion_type,
            'platform_discount_amount' => (float) ($this->platform_discount_amount ?? 0),
            'restaurant_discount_amount' => (float) ($this->restaurant_discount_amount ?? 0),
            'delivery_discount_amount' => (float) ($this->delivery_discount_amount ?? 0),
            'delivery_cost_covered_by' => $this->delivery_cost_covered_by,
            'tax_amount' => (float) $this->tax_amount,
            'total_amount' => (float) $this->total_amount,
            'customer_notes' => $this->customer_notes,
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'status_logs' => OrderStatusLogResource::collection($this->whenLoaded('statusLogs')),
            'payment' => new PaymentResource($this->whenLoaded('payment')),
            'placed_at' => $this->placed_at?->toISOString(),
            'delivered_at' => $this->delivered_at?->toISOString(),
            'cancelled_at' => $this->cancelled_at?->toISOString(),
            'rider_id' => $this->rider_id,
            'has_feedback' => $this->relationLoaded('feedback') ? (bool) $this->feedback : false,
            'feedback' => $this->whenLoaded('feedback', fn () => $this->feedback ? [
                'food_rating' => (int) $this->feedback->food_rating,
                'food_comment' => $this->feedback->food_comment,
                'restaurant_rating' => (int) $this->feedback->restaurant_rating,
                'restaurant_comment' => $this->feedback->restaurant_comment,
                'rider_rating' => $this->feedback->rider_rating !== null ? (int) $this->feedback->rider_rating : null,
                'rider_comment' => $this->feedback->rider_comment,
                'created_at' => $this->feedback->created_at?->toISOString(),
            ] : null),
            'eta' => \App\Services\OrderEtaService::calculate($this->resource),
        ];
    }
}
