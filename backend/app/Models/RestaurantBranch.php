<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RestaurantBranch extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'city_id',
        'branch_name',
        'address',
        'area',
        'phone',
        'latitude',
        'longitude',
        'opens_at',
        'closes_at',
        'delivery_radius_km',
        'is_primary',
        'is_open',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
            'delivery_radius_km' => 'decimal:2',
            'is_primary' => 'boolean',
            'is_open' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }
}
