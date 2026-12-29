<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Report extends Model
{
    public const STATUSES = ['open', 'in_review', 'resolved', 'dismissed'];

    public const STATUS_LABELS = [
        'open' => 'Open',
        'in_review' => 'In Review',
        'resolved' => 'Resolved',
        'dismissed' => 'Dismissed',
    ];

    public const CATEGORIES = [
        'order_issue' => 'Order Issue',
        'late_delivery' => 'Late Delivery',
        'wrong_item' => 'Wrong / Missing Item',
        'payment_issue' => 'Payment Issue',
        'restaurant_issue' => 'Restaurant Behavior / Quality',
        'rider_issue' => 'Rider Behavior / Issue',
        'customer_issue' => 'Customer Issue',
        'app_bug' => 'App / Website Problem',
        'other' => 'Other',
    ];

    protected $fillable = [
        'report_number',
        'user_id',
        'user_role',
        'order_id',
        'category',
        'subject',
        'description',
        'status',
        'admin_feedback',
        'admin_action',
        'reviewed_by',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
