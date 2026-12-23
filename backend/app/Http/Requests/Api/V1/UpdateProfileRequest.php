<?php

namespace App\Http\Requests\Api\V1;

class UpdateProfileRequest extends BaseApiFormRequest
{
    public function rules(): array
    {
        $userId = $this->user()?->id;

        return [
            'name' => ['sometimes', 'string', 'max:120'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:20', "unique:users,phone,{$userId}"],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
        ];
    }
}
