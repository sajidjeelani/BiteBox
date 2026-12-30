<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    use HasFactory;

    /**
     * Canonical order statuses shared across Customer, Vendor, Rider, and Super Admin portals.
     */
    public const STATUSES = [
        'pending',
        'ordered',
        'confirmed',
        'preparing',
        'ready_for_pickup',
        'out_for_delivery',
        'delivered',
        'cancelled',
    ];

    public const ACTIVE_STATUSES = [
        'pending',
        'ordered',
        'confirmed',
        'preparing',
        'ready_for_pickup',
        'out_for_delivery',
    ];

    /**
     * Statuses visible to Restaurant / Vendor accounts (excludes admin-only 'pending' pre-dispatch orders).
     */
    public const VENDOR_VISIBLE_STATUSES = [
        'ordered',
        'confirmed',
        'preparing',
        'ready_for_pickup',
        'out_for_delivery',
        'delivered',
        'cancelled',
    ];

    public const VENDOR_ACTIVE_STATUSES = [
        'ordered',
        'confirmed',
        'preparing',
        'ready_for_pickup',
        'out_for_delivery',
    ];

    public const STATUS_LABELS = [
        'pending' => 'Pending',
        'ordered' => 'Ordered',
        'confirmed' => 'Confirmed',
        'preparing' => 'Preparing',
        'ready_for_pickup' => 'Ready for Pickup',
        'out_for_delivery' => 'Picked Up',
        'delivered' => 'Delivered',
        'cancelled' => 'Cancelled',
    ];

    /**
     * Vendor-facing labels: 'ordered' (dispatched by Super Admin) is shown to restaurants as 'Pending'.
     */
    public const VENDOR_STATUS_LABELS = [
        'ordered' => 'Pending',
        'confirmed' => 'Confirmed',
        'preparing' => 'Preparing',
        'ready_for_pickup' => 'Ready for Pickup',
        'out_for_delivery' => 'Picked Up',
        'delivered' => 'Delivered',
        'cancelled' => 'Cancelled',
    ];

    public const DRIVER_STATUS_LABELS = [
        'at_restaurant' => 'At Restaurant',
        'leaving_restaurant' => 'Leaving Restaurant',
        'delivered' => 'Delivered',
    ];

    protected $fillable = [
        'order_number',
        'customer_id',
        'restaurant_id',
        'branch_id',
        'city_id',
        'rider_id',
        'address_id',
        'delivery_recipient_name',
        'delivery_phone',
        'delivery_address',
        'delivery_area',
        'delivery_landmark',
        'delivery_latitude',
        'delivery_longitude',
        'subtotal',
        'delivery_fee',
        'delivery_mode',
        'discount_amount',
        'applied_coupon_id',
        'applied_coupon_code',
        'applied_free_delivery_offer_id',
        'applied_promotion_type',
        'platform_discount_amount',
        'restaurant_discount_amount',
        'delivery_discount_amount',
        'delivery_cost_covered_by',
        'tax_amount',
        'total_amount',
        'payment_method',
        'payment_status',
        'status',
        'driver_status',
        'driver_status_updated_at',
        'estimated_prep_minutes',
        'customer_notes',
        'invoice_number',
        'invoice_notes',
        'invoiced_at',
        'invoice_sent_at',
        'cancellation_reason',
        'placed_at',
        'pickup_time',
        'delivered_at',
        'cancelled_at',
    ];

    protected function casts(): array
    {
        return [
            'delivery_latitude' => 'decimal:7',
            'delivery_longitude' => 'decimal:7',
            'subtotal' => 'decimal:2',
            'delivery_fee' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'platform_discount_amount' => 'decimal:2',
            'restaurant_discount_amount' => 'decimal:2',
            'delivery_discount_amount' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'estimated_prep_minutes' => 'integer',
            'invoiced_at' => 'datetime',
            'invoice_sent_at' => 'datetime',
            'placed_at' => 'datetime',
            'pickup_time' => 'datetime',
            'driver_status_updated_at' => 'datetime',
            'delivered_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function restaurant(): BelongsTo
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(RestaurantBranch::class, 'branch_id');
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function rider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'rider_id');
    }

    public function address(): BelongsTo
    {
        return $this->belongsTo(UserAddress::class, 'address_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function statusLogs(): HasMany
    {
        return $this->hasMany(OrderStatusLog::class)->orderBy('created_at');
    }

    public function riderAssignments(): HasMany
    {
        return $this->hasMany(RiderAssignment::class);
    }

    public function payment(): HasOne
    {
        return $this->hasOne(Payment::class);
    }

    public function feedback(): HasOne
    {
        return $this->hasOne(OrderFeedback::class);
    }

    public function scopeActive($query)
    {
        return $query->whereNotIn('status', ['delivered', 'cancelled']);
    }

    public function scopeCompleted($query)
    {
        return $query->whereIn('status', ['delivered', 'cancelled']);
    }
}
