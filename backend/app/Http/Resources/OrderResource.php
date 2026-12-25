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
            'tax_amount' => (float) $this->tax_amount,
            'total_amount' => (float) $this->total_amount,
            'customer_notes' => $this->customer_notes,
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'status_logs' => OrderStatusLogResource::collection($this->whenLoaded('statusLogs')),
            'payment' => new PaymentResource($this->whenLoaded('payment')),
            'placed_at' => $this->placed_at?->toISOString(),
            'delivered_at' => $this->delivered_at?->toISOString(),
            'cancelled_at' => $this->cancelled_at?->toISOString(),
        ];
    }
}
