<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FreeDeliveryOffer extends Model
{
    protected $fillable = [
        'title',
        'description',
        'created_by_user_id',
        'audience',
        'target_user_ids',
        'restaurant_scope',
        'restaurant_ids',
        'city_ids',
        'delivery_zones',
        'min_order_amount',
        'max_distance_km',
        'usage_limit_total',
        'used_count',
        'is_active',
        'starts_at',
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'target_user_ids' => 'array',
            'restaurant_ids' => 'array',
            'city_ids' => 'array',
            'delivery_zones' => 'array',
            'min_order_amount' => 'decimal:2',
            'max_distance_km' => 'decimal:2',
            'usage_limit_total' => 'integer',
            'used_count' => 'integer',
            'is_active' => 'boolean',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    public function isCurrentlyValid(): bool
    {
        if (! $this->is_active) {
            return false;
        }
        if ($this->starts_at && $this->starts_at->isFuture()) {
            return false;
        }
        if ($this->expires_at && $this->expires_at->isPast()) {
            return false;
        }
        if ($this->usage_limit_total !== null && $this->used_count >= $this->usage_limit_total) {
            return false;
        }
        return true;
    }
}
