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
        'referral_code',
        'referred_by_restaurant_id',
        'description',
        'cuisine_type',
        'phone',
        'email',
        'whatsapp',
        'website',
        'food_authority_license_no',
        'logo_url',
        'banner_url',
        'commission_rate',
        'is_zero_commission',
        'subscription_plan',
        'package_id',
        'subscription_status',
        'subscription_ends_at',
        'min_order_amount',
        'delivery_fee',
        'delivery_mode',
        'own_delivery_fee',
        'estimated_delivery_minutes',
        'avg_prep_minutes',
        'rating',
        'total_reviews',
        'is_featured',
        'is_open',
        'working_hours',
        'payment_settings',
        'allow_direct_payment',
        'is_active',
        'blocked_reason',
        'blocked_at',
    ];

    protected function casts(): array
    {
        return [
            'commission_rate' => 'decimal:2',
            'is_zero_commission' => 'boolean',
            'min_order_amount' => 'decimal:2',
            'delivery_fee' => 'decimal:2',
            'own_delivery_fee' => 'decimal:2',
            'estimated_delivery_minutes' => 'integer',
            'avg_prep_minutes' => 'integer',
            'rating' => 'decimal:2',
            'total_reviews' => 'integer',
            'is_featured' => 'boolean',
            'is_open' => 'boolean',
            'working_hours' => 'array',
            'payment_settings' => 'array',
            'allow_direct_payment' => 'boolean',
            'is_active' => 'boolean',
            'blocked_at' => 'datetime',
            'subscription_ends_at' => 'date',
        ];
    }

    public function isSubscriptionExpired(): bool
    {
        return $this->subscription_ends_at !== null
            && $this->subscription_ends_at->lt(today());
    }

    public function hasActiveSubscription(): bool
    {
        if (in_array($this->subscription_status, ['suspended', 'expired', 'cancelled'], true)) {
            return false;
        }
        return ! $this->isSubscriptionExpired();
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(Package::class);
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

    public function ads(): HasMany
    {
        return $this->hasMany(RestaurantAd::class)->latest();
    }

    public function approvedAds(): HasMany
    {
        return $this->hasMany(RestaurantAd::class)
            ->where('status', 'approved')
            ->where('is_active', true)
            ->where(function ($q) {
                $q->whereNull('starts_at')->orWhereDate('starts_at', '<=', today());
            })
            ->where(function ($q) {
                $q->whereNull('ends_at')->orWhereDate('ends_at', '>=', today());
            })
            ->latest();
    }

    public function getEffectiveDeliveryFeeAttribute(): float
    {
        if ($this->delivery_mode === 'own_delivery' && $this->own_delivery_fee !== null) {
            return (float) $this->own_delivery_fee;
        }

        if ($this->delivery_fee !== null) {
            return (float) $this->delivery_fee;
        }

        return (float) ($this->city?->default_delivery_fee ?? 80.00);
    }
}
