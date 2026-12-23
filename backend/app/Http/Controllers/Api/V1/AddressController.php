<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\StoreAddressRequest;
use App\Http\Requests\Api\V1\UpdateAddressRequest;
use App\Http\Resources\UserAddressResource;
use App\Models\City;
use App\Models\UserAddress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AddressController extends BaseApiController
{
    public function index(Request $request): JsonResponse
    {
        $addresses = $request->user()
            ->addresses()
            ->with('city')
            ->orderByDesc('is_default')
            ->latest()
            ->get();

        return $this->successResponse(
            UserAddressResource::collection($addresses),
            'Addresses retrieved successfully.'
        );
    }

    public function store(StoreAddressRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $cityId = $data['city_id']
            ?? $user->city_id
            ?? City::active()->where('slug', 'sukkur')->value('id');

        $isDefault = (bool) ($data['is_default'] ?? ! $user->addresses()->exists());

        if ($isDefault) {
            $user->addresses()->update(['is_default' => false]);
        }

        $address = $user->addresses()->create([
            'city_id' => $cityId,
            'label' => $data['label'],
            'recipient_name' => $data['recipient_name'] ?? $user->name,
            'phone' => $data['phone'],
            'street_address' => $data['street_address'],
            'area' => $data['area'] ?? null,
            'landmark' => $data['landmark'] ?? null,
            'latitude' => $data['latitude'] ?? null,
            'longitude' => $data['longitude'] ?? null,
            'is_default' => $isDefault,
        ]);

        return $this->successResponse(
            new UserAddressResource($address->load('city')),
            'Address added successfully.',
            201
        );
    }

    public function update(UpdateAddressRequest $request, UserAddress $address): JsonResponse
    {
        $user = $request->user();

        if ($address->user_id !== $user->id) {
            return $this->errorResponse('Address not found.', null, 404);
        }

        $data = $request->validated();

        if (! empty($data['is_default'])) {
            $user->addresses()->where('id', '!=', $address->id)->update(['is_default' => false]);
        }

        $address->update($data);

        return $this->successResponse(
            new UserAddressResource($address->fresh()->load('city')),
            'Address updated successfully.'
        );
    }

    public function destroy(Request $request, UserAddress $address): JsonResponse
    {
        $user = $request->user();

        if ($address->user_id !== $user->id) {
            return $this->errorResponse('Address not found.', null, 404);
        }

        $wasDefault = $address->is_default;
        $address->delete();

        if ($wasDefault) {
            $user->addresses()->latest()->first()?->update(['is_default' => true]);
        }

        return $this->successResponse(null, 'Address deleted successfully.');
    }
}
