<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Package extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'target_type',
        'price',
        'duration_days',
        'commission_rate',
        'max_limit',
        'max_orders',
        'max_menu_items',
        'web_portal_access',
        'order_notifications',
        'cod_payout_label',
        'digital_payout_days',
        'is_trial',
        'requires_cnic',
        'description',
        'features',
        'is_active',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'duration_days' => 'integer',
            'commission_rate' => 'decimal:2',
            'max_limit' => 'integer',
            'max_orders' => 'integer',
            'max_menu_items' => 'integer',
            'web_portal_access' => 'boolean',
            'order_notifications' => 'boolean',
            'digital_payout_days' => 'integer',
            'is_trial' => 'boolean',
            'requires_cnic' => 'boolean',
            'features' => 'array',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function restaurants(): HasMany
    {
        return $this->hasMany(Restaurant::class);
    }

    public function driverProfiles(): HasMany
    {
        return $this->hasMany(DriverProfile::class);
    }

    public function subscriptionRequests(): HasMany
    {
        return $this->hasMany(SubscriptionRequest::class);
    }
}
