<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\City;
use App\Models\Order;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminManagementController extends BaseAdminController
{
    public function getSettings(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        return $this->successResponse([
            'store_status' => SystemSetting::ordersStatus(),
            'bitebox_contact' => [
                'name' => config('bitebox.name'),
                'tagline' => config('bitebox.tagline'),
                'phone' => config('bitebox.phone'),
                'email' => config('bitebox.email'),
                'website' => config('bitebox.website'),
                'address' => config('bitebox.address'),
            ],
        ], 'Settings retrieved.');
    }

    public function updateOrdersStatus(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $request->validate([
            'accepting_orders' => 'required|boolean',
            'close_reason' => 'nullable|string|max:300',
        ]);

        SystemSetting::setValue('orders_accepting_enabled', (bool) $data['accepting_orders']);
        SystemSetting::setValue('orders_close_reason', trim((string) ($data['close_reason'] ?? '')));

        return $this->successResponse(
            SystemSetting::ordersStatus(),
            $data['accepting_orders']
                ? 'Platform is now OPEN and accepting orders.'
                : 'All new orders are now CLOSED with your alert banner live on the storefront.'
        );
    }

    public function listAdmins(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'admins')) {
            return $denied;
        }

        $admins = User::where('role', 'admin')
            ->latest()
            ->get(['id', 'name', 'email', 'phone', 'is_super_admin', 'permissions', 'is_active', 'created_at']);

        return $this->successResponse([
            'admins' => $admins,
            'available_permissions' => User::ADMIN_PERMISSIONS,
        ], 'Admins retrieved.');
    }

    public function storeAdmin(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'admins')) {
            return $denied;
        }

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'phone' => 'nullable|string|max:30',
            'password' => 'required|string|min:6',
            'is_super_admin' => 'boolean',
            'permissions' => 'nullable|array',
            'permissions.*' => 'string',
        ]);

        $admin = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'role' => 'admin',
            'is_super_admin' => (bool) ($data['is_super_admin'] ?? false),
            'permissions' => $data['is_super_admin'] ?? false
                ? User::ADMIN_PERMISSIONS
                : array_values($data['permissions'] ?? ['dashboard', 'live_orders']),
            'is_active' => true,
            'password' => Hash::make($data['password']),
        ]);

        return $this->successResponse($admin, 'Admin account created with assigned permissions.', 201);
    }

    public function updateAdmin(Request $request, User $user): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'admins')) {
            return $denied;
        }

        if ($user->role !== 'admin') {
            return $this->errorResponse('User is not an admin.', null, 422);
        }

        $data = $request->validate([
            'is_super_admin' => 'sometimes|boolean',
            'is_active' => 'sometimes|boolean',
            'permissions' => 'sometimes|array',
        ]);

        $user->update($data);

        return $this->successResponse($user->fresh(), 'Admin permissions updated.');
    }

    public function listDrivers(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $drivers = User::where('role', 'rider')
            ->with('city:id,name')
            ->orderByDesc('is_online')
            ->get()
            ->map(fn ($d) => [
                'id' => $d->id,
                'name' => $d->name,
                'email' => $d->email,
                'phone' => $d->phone,
                'city' => $d->city?->name,
                'is_online' => (bool) $d->is_online,
                'is_active' => (bool) $d->is_active,
                'active_orders' => Order::where('rider_id', $d->id)->whereIn('status', Order::ACTIVE_STATUSES)->count(),
                'delivered_orders' => Order::where('rider_id', $d->id)->where('status', 'delivered')->count(),
            ]);

        return $this->successResponse($drivers, 'Drivers retrieved.');
    }

    public function storeDriver(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:30',
            'password' => 'required|string|min:6',
            'city_id' => 'nullable|integer|exists:cities,id',
        ]);

        $driver = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'],
            'role' => 'rider',
            'city_id' => $data['city_id'] ?? City::first()?->id,
            'is_active' => true,
            'is_online' => true,
            'password' => Hash::make($data['password']),
        ]);

        return $this->successResponse($driver, 'Driver registered successfully.', 201);
    }

    public function toggleDriverOnline(Request $request, User $user): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $user->update(['is_online' => ! $user->is_online]);

        return $this->successResponse(
            ['id' => $user->id, 'is_online' => (bool) $user->is_online],
            $user->is_online ? 'Driver set online.' : 'Driver set offline.'
        );
    }

    public function listCustomers(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'customers')) {
            return $denied;
        }

        $customers = User::where('role', 'customer')
            ->withCount('orders')
            ->latest()
            ->get()
            ->map(fn ($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'email' => $c->email,
                'phone' => $c->phone,
                'client_score' => (float) ($c->client_score ?? 5.0),
                'phone_verified' => (bool) $c->phone_verified_at,
                'email_verified' => (bool) $c->email_verified_at,
                'orders_count' => (int) $c->orders_count,
                'is_active' => (bool) $c->is_active,
            ]);

        return $this->successResponse($customers, 'Customers retrieved.');
    }
}
