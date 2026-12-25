<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DriverCashCollection extends Model
{
    use HasFactory;

    protected $fillable = [
        'driver_id',
        'collected_by',
        'amount',
        'payment_method',
        'reference',
        'note',
        'collected_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'collected_at' => 'datetime',
        ];
    }

    public function driver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'driver_id');
    }

    public function collector(): BelongsTo
    {
        return $this->belongsTo(User::class, 'collected_by');
    }

    /**
     * Single source of truth for cash currently owed by a driver (Cash in Hand):
     * delivered COD order amount EXCLUDING delivery_fee (since delivery fee belongs to the driver)
     * minus cash already handed over to admin.
     */
    public static function cashInHandForDriver(int $driverId): float
    {
        $totalCodCollected = (float) Order::where('rider_id', $driverId)
            ->where('status', 'delivered')
            ->where('payment_method', 'cod')
            ->where('payment_status', 'collected')
            ->selectRaw('COALESCE(SUM(CASE WHEN total_amount > COALESCE(delivery_fee, 0) THEN total_amount - COALESCE(delivery_fee, 0) ELSE 0 END), 0) as net_cod')
            ->value('net_cod');

        $totalHandedOver = (float) static::where('driver_id', $driverId)->sum('amount');

        return max(0.0, round($totalCodCollected - $totalHandedOver, 2));
    }
}
