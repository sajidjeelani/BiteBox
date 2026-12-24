<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DriverProfile extends Model
{
    protected $fillable = [
        'user_id',
        'full_name',
        'father_name',
        'cnic_number',
        'licence_number',
        'vehicle_type',
        'vehicle_number',
        'address',
        'emergency_contact_name',
        'emergency_contact_phone',
        'nic_front_path',
        'nic_back_path',
        'licence_path',
        'live_photo_path',
        'approved_at',
    ];

    protected $casts = [
        'approved_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
