<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\DriverProfile;
use App\Models\Package;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminPackageController extends BaseAdminController
{
    /**
     * List all dynamic packages (optionally filtered by target_type).
     */
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        $targetType = $request->query('target_type');

        $query = Package::withCount(['restaurants', 'driverProfiles'])
            ->orderBy('target_type')
            ->orderBy('sort_order')
            ->orderBy('price');

        if (in_array($targetType, ['restaurant', 'deliveryman'], true)) {
            $query->where('target_type', $targetType);
        }

        $packages = $query->get()->map(fn (Package $p) => [
            'id' => $p->id,
            'name' => $p->name,
            'slug' => $p->slug,
            'target_type' => $p->target_type,
            'price' => (float) $p->price,
            'duration_days' => (int) $p->duration_days,
            'commission_rate' => (float) $p->commission_rate,
            'max_limit' => $p->max_limit !== null ? (int) $p->max_limit : null,
            'description' => $p->description,
            'features' => is_array($p->features) ? $p->features : [],
            'is_active' => (bool) $p->is_active,
            'sort_order' => (int) $p->sort_order,
            'assigned_count' => $p->target_type === 'restaurant'
                ? (int) $p->restaurants_count
                : (int) $p->driver_profiles_count,
        ]);

        return $this->successResponse($packages, 'Packages retrieved.');
    }

    /**
     * Admin only: Create a new dynamic package.
     */
    public function store(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'target_type' => ['required', Rule::in(['restaurant', 'deliveryman'])],
            'price' => 'required|numeric|min:0',
            'duration_days' => 'nullable|integer|min:0|max:3650',
            'commission_rate' => 'nullable|numeric|min:0|max:100',
            'max_limit' => 'nullable|integer|min:0',
            'description' => 'nullable|string|max:1000',
            'features' => 'nullable|array',
            'features.*' => 'string|max:200',
            'is_active' => 'sometimes|boolean',
            'sort_order' => 'nullable|integer|min:0',
        ]);

        $baseSlug = Str::slug($data['name']);
        $slug = $baseSlug ?: 'pkg';
        $i = 1;
        while (Package::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . (++$i);
        }

        $features = collect($data['features'] ?? [])
            ->map(fn ($f) => trim((string) $f))
            ->filter()
            ->values()
            ->all();

        $package = Package::create([
            'name' => $data['name'],
            'slug' => $slug,
            'target_type' => $data['target_type'],
            'price' => $data['price'],
            'duration_days' => $data['duration_days'] ?? 30,
            'commission_rate' => $data['commission_rate'] ?? 0,
            'max_limit' => $data['max_limit'] ?? null,
            'description' => $data['description'] ?? null,
            'features' => $features,
            'is_active' => $data['is_active'] ?? true,
            'sort_order' => $data['sort_order'] ?? 0,
        ]);

        return $this->successResponse($package, 'Package created successfully.', 201);
    }

    /**
     * Admin only: Update an existing package.
     */
    public function update(Request $request, Package $package): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        $data = $request->validate([
            'name' => 'sometimes|string|max:120',
            'price' => 'sometimes|numeric|min:0',
            'duration_days' => 'nullable|integer|min:0|max:3650',
            'commission_rate' => 'nullable|numeric|min:0|max:100',
            'max_limit' => 'nullable|integer|min:0',
            'description' => 'nullable|string|max:1000',
            'features' => 'nullable|array',
            'features.*' => 'string|max:200',
            'is_active' => 'sometimes|boolean',
            'sort_order' => 'nullable|integer|min:0',
        ]);

        if (array_key_exists('features', $data)) {
            $data['features'] = collect($data['features'] ?? [])
                ->map(fn ($f) => trim((string) $f))
                ->filter()
                ->values()
                ->all();
        }

        $package->update($data);

        return $this->successResponse($package->fresh(), 'Package updated successfully.');
    }

    /**
     * Admin only: Delete a package. Assigned restaurants/drivers keep operating with package_id set to null.
     */
    public function destroy(Request $request, Package $package): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        $package->delete();

        return $this->successResponse(null, 'Package deleted successfully.');
    }

    /**
     * Admin only: Assign a restaurant package to a restaurant.
     */
    public function assignToRestaurant(Request $request, Package $package, Restaurant $restaurant): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'restaurants')) {
            return $denied;
        }

        if ($package->target_type !== 'restaurant') {
            return $this->errorResponse('This package is not a restaurant package.', null, 422);
        }

        $restaurant->update([
            'package_id' => $package->id,
            'subscription_plan' => $package->slug,
            'subscription_status' => 'active',
            'subscription_ends_at' => $package->duration_days > 0 ? today()->addDays($package->duration_days) : null,
            'commission_rate' => (float) $package->commission_rate,
            'is_zero_commission' => (float) $package->commission_rate === 0.0,
        ]);

        return $this->successResponse(
            $restaurant->fresh()->load('package:id,name,slug,price,duration_days'),
            "Assigned {$package->name} package to {$restaurant->name}."
        );
    }

    /**
     * Admin only: Assign a deliveryman package to a driver.
     */
    public function assignToDriver(Request $request, Package $package, User $user): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        if ($package->target_type !== 'deliveryman') {
            return $this->errorResponse('This package is not a deliveryman package.', null, 422);
        }

        if ($user->role !== 'rider') {
            return $this->errorResponse('Selected user is not a delivery driver.', null, 422);
        }

        $profile = DriverProfile::firstOrCreate(
            ['user_id' => $user->id],
            [
                'full_name' => $user->name,
                'vehicle_type' => 'bike',
            ]
        );

        $profile->update([
            'package_id' => $package->id,
            'package_assigned_at' => now(),
        ]);

        return $this->successResponse(
            $profile->fresh()->load('package:id,name,slug,price,duration_days'),
            "Assigned {$package->name} package to {$user->name}."
        );
    }
}
