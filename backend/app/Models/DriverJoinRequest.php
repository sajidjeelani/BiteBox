<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DriverJoinRequest extends Model
{
    protected $fillable = [
        'full_name',
        'father_name',
        'email',
        'phone',
        'password_hash',
        'city_id',
        'address',
        'cnic_number',
        'licence_number',
        'vehicle_type',
        'vehicle_number',
        'emergency_contact_name',
        'emergency_contact_phone',
        'nic_front_path',
        'nic_back_path',
        'licence_path',
        'bike_document_path',
        'plate_photo_path',
        'live_photo_path',
        'status',
        'admin_note',
        'reviewed_by',
        'reviewed_at',
        'created_user_id',
    ];

    protected $hidden = [
        'password_hash',
    ];

    protected $casts = [
        'reviewed_at' => 'datetime',
    ];

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
