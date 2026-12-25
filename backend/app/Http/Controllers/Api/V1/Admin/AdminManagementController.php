<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\City;
use App\Models\Order;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class AdminManagementController extends BaseAdminController
{
    public function getSettings(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        return $this->successResponse([
            'store_status' => SystemSetting::ordersStatus(),
            'business' => SystemSetting::businessSettings(),
        ], 'Settings retrieved.');
    }

    public function updateBusinessSettings(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $request->validate([
            // Company Information
            'company_name' => 'required|string|max:120',
            'company_tagline' => 'nullable|string|max:180',
            'company_email' => 'nullable|email|max:160',
            'company_phone' => 'nullable|string|max:50',
            'company_whatsapp' => 'nullable|string|max:50',
            'company_country' => 'nullable|string|max:100',
            'company_address' => 'nullable|string|max:300',
            'company_website' => 'nullable|string|max:200',
            'company_latitude' => 'nullable|string|max:40',
            'company_longitude' => 'nullable|string|max:40',
            'company_logo_url' => 'nullable|string|max:500',
            'company_favicon_url' => 'nullable|string|max:500',
            'receipt_footer' => 'nullable|string|max:300',

            // General Settings
            'timezone' => 'nullable|string|max:80',
            'time_format' => 'nullable|in:12h,24h',
            'currency_code' => 'nullable|string|max:12',
            'currency_symbol' => 'nullable|string|max:12',
            'currency_position' => 'nullable|in:left,right',
            'decimal_digits' => 'nullable|integer|min:0|max:4',
            'copyright_text' => 'nullable|string|max:250',
            'cookies_text' => 'nullable|string|max:500',
            'cookies_enabled' => 'nullable|boolean',

            // Business Rule Settings
            'default_commission_pct' => 'nullable|numeric|min:0|max:100',
            'delivery_commission_pct' => 'nullable|numeric|min:0|max:100',
            'free_delivery_over_enabled' => 'nullable|boolean',
            'free_delivery_over_amount' => 'nullable|numeric|min:0',
            'free_delivery_distance_enabled' => 'nullable|boolean',
            'free_delivery_distance_km' => 'nullable|numeric|min:0',
            'veg_nonveg_enabled' => 'nullable|boolean',
            'commission_model_enabled' => 'nullable|boolean',
            'subscription_model_enabled' => 'nullable|boolean',
            'include_tax_enabled' => 'nullable|boolean',
            'admin_order_notification_enabled' => 'nullable|boolean',
            'order_notification_type' => 'nullable|in:firebase,manual',
            'additional_charge_enabled' => 'nullable|boolean',
            'additional_charge_name' => 'nullable|string|max:120',
            'additional_charge_amount' => 'nullable|numeric|min:0',
            'partial_payment_enabled' => 'nullable|boolean',
            'partial_payment_method' => 'nullable|in:cod,digital,both',
            'guest_checkout_enabled' => 'nullable|boolean',
            'country_picker_enabled' => 'nullable|boolean',
        ]);

        $saved = SystemSetting::saveBusinessSettings($data);

        return $this->successResponse($saved, 'Business settings saved and applied across BiteBox.');
    }

    public function uploadBranding(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $request->validate([
            'file' => 'required|image|mimes:png,jpg,jpeg,webp,ico|max:2048',
            'type' => 'nullable|in:logo,favicon',
        ]);

        $file = $request->file('file');
        $prefix = $request->input('type', 'logo');
        $dir = public_path('uploads/branding');
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $ext = strtolower($file->getClientOriginalExtension() ?: 'png');
        if (! in_array($ext, ['png', 'jpg', 'jpeg', 'webp', 'ico'], true)) {
            $ext = 'png';
        }
        $filename = $prefix . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
        $file->move($dir, $filename);

        return $this->successResponse([
            'url' => url('uploads/branding/' . $filename),
        ], 'Image uploaded.');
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

        if (! $request->user()->is_super_admin) {
            return $this->errorResponse('Only a Super Admin can create new admin accounts.', null, 403);
        }

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|unique:users,email',
            'phone' => 'nullable|string|max:30',
            'password' => 'required|string|min:6',
            'is_super_admin' => 'boolean',
            'permissions' => 'nullable|array',
            'permissions.*' => ['string', Rule::in(User::ADMIN_PERMISSIONS)],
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

        $actor = $request->user();

        if ($user->role !== 'admin') {
            return $this->errorResponse('User is not an admin.', null, 422);
        }

        // Strict account isolation: no admin or super admin can access or modify another admin/super admin account.
        if (! $actor->is_super_admin) {
            return $this->errorResponse('Admins cannot modify other admin or Super Admin accounts.', null, 403);
        }

        if ($user->is_super_admin && $user->id !== $actor->id) {
            return $this->errorResponse('No one can access or modify another Super Admin account.', null, 403);
        }

        if ($user->id === $actor->id) {
            return $this->errorResponse('You cannot modify your own admin role or active status here.', null, 403);
        }

        $data = $request->validate([
            'is_active' => 'sometimes|boolean',
            'permissions' => 'sometimes|array',
            'permissions.*' => ['string', Rule::in(User::ADMIN_PERMISSIONS)],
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
