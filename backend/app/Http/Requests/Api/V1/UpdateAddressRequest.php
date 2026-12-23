<?php

namespace App\Http\Requests\Api\V1;

class UpdateAddressRequest extends BaseApiFormRequest
{
    public function rules(): array
    {
        return [
            'city_id' => ['sometimes', 'integer', 'exists:cities,id'],
            'label' => ['sometimes', 'string', 'max:50'],
            'recipient_name' => ['sometimes', 'nullable', 'string', 'max:120'],
            'phone' => ['sometimes', 'string', 'max:20'],
            'street_address' => ['sometimes', 'string', 'max:255'],
            'area' => ['sometimes', 'nullable', 'string', 'max:120'],
            'landmark' => ['sometimes', 'nullable', 'string', 'max:150'],
            'latitude' => ['sometimes', 'nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['sometimes', 'nullable', 'numeric', 'between:-180,180'],
            'is_default' => ['sometimes', 'boolean'],
        ];
    }
}
