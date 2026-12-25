<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DriverProfile extends Model
{
    protected $fillable = [
        'user_id',
        'package_id',
        'package_assigned_at',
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
        'bike_document_path',
        'plate_photo_path',
        'live_photo_path',
        'approved_at',
        'allow_direct_payment',
        'payment_settings',
    ];

    protected $casts = [
        'approved_at' => 'datetime',
        'package_assigned_at' => 'datetime',
        'allow_direct_payment' => 'boolean',
        'payment_settings' => 'array',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(Package::class);
    }
}
