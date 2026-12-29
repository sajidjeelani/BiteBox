<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderFeedback extends Model
{
    protected $table = 'order_feedbacks';

    protected $fillable = [
        'order_id',
        'customer_id',
        'restaurant_id',
        'rider_id',
        'food_rating',
        'food_comment',
        'restaurant_rating',
        'restaurant_comment',
        'rider_rating',
        'rider_comment',
    ];

    protected function casts(): array
    {
        return [
            'food_rating' => 'integer',
            'restaurant_rating' => 'integer',
            'rider_rating' => 'integer',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function rider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'rider_id');
    }
}
