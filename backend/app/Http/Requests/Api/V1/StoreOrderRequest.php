<?php

namespace App\Http\Requests\Api\V1;

class StoreOrderRequest extends BaseApiFormRequest
{
    public function rules(): array
    {
        return [
            'restaurant_id' => ['required', 'integer', 'exists:restaurants,id'],
            'address_id' => ['nullable', 'integer', 'exists:user_addresses,id'],
            'new_address' => ['nullable', 'array'],
            'new_address.label' => ['nullable', 'string', 'max:50'],
            'new_address.recipient_name' => ['nullable', 'string', 'max:120'],
            'new_address.phone' => ['required_with:new_address', 'string', 'max:20'],
            'new_address.street_address' => ['required_with:new_address', 'string', 'max:255'],
            'new_address.area' => ['nullable', 'string', 'max:120'],
            'new_address.landmark' => ['nullable', 'string', 'max:150'],
            'new_address.latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'new_address.longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'new_address.save_address' => ['nullable', 'boolean'],
            'payment_method' => ['required', 'in:cod,easypaisa,jazzcash,card'],
            'payment_target' => ['nullable', 'in:restaurant,driver'],
            'payment_target_driver_id' => ['nullable', 'integer', 'exists:users,id'],
            'payment_reference' => ['nullable', 'string', 'max:120'],
            'coupon_code' => ['nullable', 'string', 'max:50'],
            'distance_km' => ['nullable', 'numeric', 'min:0'],
            'customer_notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.menu_item_id' => ['required', 'integer', 'exists:menu_items,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
            'items.*.special_instructions' => ['nullable', 'string', 'max:255'],
            'items.*.selected_option_ids' => ['nullable', 'array'],
            'items.*.selected_option_ids.*' => ['integer', 'exists:menu_item_options,id'],
            'items.*.unavailable_action' => ['nullable', 'in:remove_item,cancel_order,call_me'],
        ];
    }

    public function messages(): array
    {
        return [
            'payment_method.in' => 'Invalid payment method selected.',
        ];
    }
}
