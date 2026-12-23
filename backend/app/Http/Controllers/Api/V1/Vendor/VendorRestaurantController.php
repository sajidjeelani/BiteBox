<?php

namespace App\Http\Controllers\Api\V1\Vendor;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class VendorRestaurantController extends BaseVendorController
{
    public function show(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        return $this->successResponse([
            'id' => $restaurant->id,
            'name' => $restaurant->name,
            'slug' => $restaurant->slug,
            'description' => $restaurant->description,
            'cuisine_type' => $restaurant->cuisine_type,
            'phone' => $restaurant->phone,
            'email' => $restaurant->email,
            'whatsapp' => $restaurant->whatsapp,
            'website' => $restaurant->website,
            'food_authority_license_no' => $restaurant->food_authority_license_no,
            'logo_url' => $restaurant->logo_url,
            'banner_url' => $restaurant->banner_url,
            'min_order_amount' => (float) $restaurant->min_order_amount,
            'delivery_fee' => (float) ($restaurant->delivery_fee ?? 80),
            'delivery_mode' => $restaurant->delivery_mode ?? 'bitebox_delivery',
            'own_delivery_fee' => $restaurant->own_delivery_fee !== null ? (float) $restaurant->own_delivery_fee : null,
            'estimated_delivery_minutes' => (int) ($restaurant->estimated_delivery_minutes ?? 30),
            'avg_prep_minutes' => (int) ($restaurant->avg_prep_minutes ?? 25),
            'is_open' => (bool) $restaurant->is_open,
            'is_active' => (bool) $restaurant->is_active,
            'working_hours' => $restaurant->working_hours ?? [],
            'payment_settings' => $restaurant->payment_settings ?? [
                'cod_enabled' => true,
                'easypaisa_enabled' => false,
                'easypaisa_account_title' => '',
                'easypaisa_number' => '',
                'easypaisa_qr_url' => null,
                'jazzcash_enabled' => false,
                'jazzcash_account_title' => '',
                'jazzcash_number' => '',
                'jazzcash_qr_url' => null,
                'bank_enabled' => false,
                'bank_name' => '',
                'bank_account_title' => '',
                'bank_iban' => '',
                'bank_qr_url' => null,
                'payment_instructions' => '',
            ],
            'city' => $restaurant->city ? [
                'id' => $restaurant->city->id,
                'name' => $restaurant->city->name,
            ] : null,
            'primary_branch' => $restaurant->primaryBranch ? [
                'id' => $restaurant->primaryBranch->id,
                'branch_name' => $restaurant->primaryBranch->branch_name,
                'address' => $restaurant->primaryBranch->address,
                'area' => $restaurant->primaryBranch->area,
                'phone' => $restaurant->primaryBranch->phone,
                'opens_at' => $restaurant->primaryBranch->opens_at,
                'closes_at' => $restaurant->primaryBranch->closes_at,
                'delivery_radius_km' => (float) ($restaurant->primaryBranch->delivery_radius_km ?? 8),
            ] : null,
        ], 'Restaurant settings retrieved.');
    }

    public function update(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $data = $request->validate([
            'name' => 'sometimes|string|max:160',
            'description' => 'nullable|string|max:1000',
            'cuisine_type' => 'nullable|string|max:120',
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:160',
            'whatsapp' => 'nullable|string|max:30',
            'website' => 'nullable|string|max:255',
            'food_authority_license_no' => 'nullable|string|max:100',
            'logo_url' => 'nullable|string|max:500',
            'banner_url' => 'nullable|string|max:500',
            'min_order_amount' => 'nullable|numeric|min:0',
            'delivery_fee' => 'nullable|numeric|min:0',
            'delivery_mode' => 'nullable|in:bitebox_delivery,own_delivery,both',
            'own_delivery_fee' => 'nullable|numeric|min:0',
            'estimated_delivery_minutes' => 'nullable|integer|min:10|max:180',
            'avg_prep_minutes' => 'nullable|integer|min:5|max:180',
            'address' => 'nullable|string|max:255',
            'area' => 'nullable|string|max:120',
            'delivery_radius_km' => 'nullable|numeric|min:1|max:50',
        ]);

        $branchFields = ['address', 'area', 'delivery_radius_km'];
        $branchData = array_intersect_key($data, array_flip($branchFields));
        $restaurantData = array_diff_key($data, array_flip($branchFields));

        $restaurant->update($restaurantData);

        if (! empty($branchData) && $restaurant->primaryBranch) {
            $restaurant->primaryBranch->update($branchData);
        }

        return $this->show($request);
    }

    public function toggleStatus(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $isOpen = $request->has('is_open')
            ? $request->boolean('is_open')
            : ! $restaurant->is_open;

        $restaurant->update(['is_open' => $isOpen]);

        return $this->successResponse(
            ['is_open' => (bool) $restaurant->is_open],
            $isOpen ? 'Restaurant is now Online and accepting orders.' : 'Restaurant is now Offline.'
        );
    }

    public function updateHours(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $data = $request->validate([
            'working_hours' => 'required|array',
        ]);

        $restaurant->update(['working_hours' => $data['working_hours']]);

        // Also sync Monday/default open & close onto primary branch for backward compatibility
        $monday = $data['working_hours']['monday'] ?? null;
        if ($monday && $restaurant->primaryBranch) {
            $restaurant->primaryBranch->update([
                'opens_at' => $monday['open'] ?? $restaurant->primaryBranch->opens_at,
                'closes_at' => $monday['close'] ?? $restaurant->primaryBranch->closes_at,
            ]);
        }

        return $this->successResponse(
            ['working_hours' => $restaurant->working_hours],
            'Working hours updated successfully.'
        );
    }

    public function updatePayments(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $data = $request->validate([
            'payment_settings' => 'required|array',
        ]);

        $current = $restaurant->payment_settings ?? [];
        $updated = array_merge($current, $data['payment_settings']);

        $restaurant->update(['payment_settings' => $updated]);

        return $this->successResponse(
            ['payment_settings' => $restaurant->payment_settings],
            'Payment settings updated successfully.'
        );
    }

    public function uploadImage(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $request->validate([
            'image' => 'required|image|max:4096',
            'folder' => 'nullable|in:logos,banners,items,qr,ads',
        ]);

        $folder = $request->input('folder', 'items');
        $path = $request->file('image')->store("vendor/{$restaurant->id}/{$folder}", 'public');
        $url = Storage::disk('public')->url($path);

        return $this->successResponse(
            ['url' => $url, 'path' => $path],
            'Image uploaded successfully.'
        );
    }
}
