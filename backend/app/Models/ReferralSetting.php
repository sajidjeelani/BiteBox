<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReferralSetting extends Model
{
    protected $fillable = [
        'is_enabled',
        'customer_enabled',
        'restaurant_enabled',
        'rider_enabled',
        'customer_reward_percent',
        'restaurant_reward_days',
        'rider_reward_days',
        'max_rewards_per_month',
        'terms_and_conditions',
    ];

    protected function casts(): array
    {
        return [
            'is_enabled' => 'boolean',
            'customer_enabled' => 'boolean',
            'restaurant_enabled' => 'boolean',
            'rider_enabled' => 'boolean',
            'customer_reward_percent' => 'decimal:2',
            'restaurant_reward_days' => 'integer',
            'rider_reward_days' => 'integer',
            'max_rewards_per_month' => 'integer',
        ];
    }

    public static function current(): self
    {
        $row = static::first();
        if ($row) {
            return $row;
        }

        return static::create([
            'is_enabled' => true,
            'customer_enabled' => true,
            'restaurant_enabled' => true,
            'rider_enabled' => true,
            'customer_reward_percent' => 20.00,
            'restaurant_reward_days' => 7,
            'rider_reward_days' => 7,
            'max_rewards_per_month' => 5,
            'terms_and_conditions' => 'BiteBox reserves the right to suspend or permanently block accounts involved in referral misuse or fraudulent activity.',
        ]);
    }
}
