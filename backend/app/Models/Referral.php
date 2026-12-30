<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Referral extends Model
{
    protected $fillable = [
        'referral_type',
        'referral_code_used',
        'referrer_user_id',
        'referrer_restaurant_id',
        'referred_user_id',
        'referred_restaurant_id',
        'qualifying_order_id',
        'status',
        'reward_type',
        'reward_value',
        'reward_status',
        'reward_applied_order_id',
        'reward_granted_at',
        'reward_used_at',
        'fraud_flags',
        'admin_note',
    ];

    protected function casts(): array
    {
        return [
            'reward_value' => 'decimal:2',
            'reward_granted_at' => 'datetime',
            'reward_used_at' => 'datetime',
            'fraud_flags' => 'array',
        ];
    }

    public function referrer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'referrer_user_id');
    }

    public function referrerRestaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class, 'referrer_restaurant_id');
    }

    public function referredUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'referred_user_id');
    }

    public function referredRestaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class, 'referred_restaurant_id');
    }

    public function qualifyingOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'qualifying_order_id');
    }

    public function appliedOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'reward_applied_order_id');
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(ReferralAuditLog::class)->latest();
    }
}
