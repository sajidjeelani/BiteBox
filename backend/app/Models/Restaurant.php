<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Restaurant extends Model
{
    use HasFactory;

    protected $fillable = [
        'owner_id',
        'city_id',
        'name',
        'slug',
        'description',
        'cuisine_type',
        'phone',
        'food_authority_license_no',
        'logo_url',
        'banner_url',
        'commission_rate',
        'is_zero_commission',
        'min_order_amount',
        'delivery_fee',
        'estimated_delivery_minutes',
        'rating',
        'total_reviews',
        'is_featured',
        'is_open',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'commission_rate' => 'decimal:2',
            'is_zero_commission' => 'boolean',
            'min_order_amount' => 'decimal:2',
            'delivery_fee' => 'decimal:2',
            'estimated_delivery_minutes' => 'integer',
            'rating' => 'decimal:2',
            'total_reviews' => 'integer',
            'is_featured' => 'boolean',
            'is_open' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function branches(): HasMany
    {
        return $this->hasMany(RestaurantBranch::class);
    }

    public function primaryBranch(): HasOne
    {
        return $this->hasOne(RestaurantBranch::class)->where('is_primary', true);
    }

    public function menuCategories(): HasMany
    {
        return $this->hasMany(MenuCategory::class)->orderBy('sort_order');
    }

    public function menuItems(): HasMany
    {
        return $this->hasMany(MenuItem::class)->orderBy('sort_order');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function getEffectiveDeliveryFeeAttribute(): float
    {
        if ($this->delivery_fee !== null) {
            return (float) $this->delivery_fee;
        }

        return (float) ($this->city?->default_delivery_fee ?? 80.00);
    }
}
