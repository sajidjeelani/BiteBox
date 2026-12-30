<?php

namespace App\Http\Requests\Api\V1;

class RegisterRequest extends BaseApiFormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:191', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:20', 'unique:users,phone'],
            'city_id' => ['nullable', 'integer', 'exists:cities,id'],
            'referral_code' => ['nullable', 'string', 'max:24'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ];
    }
}
