<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MenuItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'restaurant_id',
        'menu_category_id',
        'name',
        'slug',
        'description',
        'price',
        'discount_price',
        'discount_type',
        'discount_value',
        'discount_starts_at',
        'discount_expires_at',
        'discount_active',
        'image_url',
        'is_available',
        'is_blocked',
        'is_featured',
        'is_vegetarian',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'discount_price' => 'decimal:2',
            'discount_value' => 'decimal:2',
            'discount_starts_at' => 'datetime',
            'discount_expires_at' => 'datetime',
            'discount_active' => 'boolean',
            'is_available' => 'boolean',
            'is_blocked' => 'boolean',
            'is_featured' => 'boolean',
            'is_vegetarian' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(MenuCategory::class, 'menu_category_id');
    }

    public function optionGroups(): HasMany
    {
        return $this->hasMany(MenuItemOptionGroup::class)->orderBy('sort_order');
    }

    public function getEffectivePriceAttribute(): float
    {
        return (float) ($this->discount_price ?? $this->price);
    }
}
