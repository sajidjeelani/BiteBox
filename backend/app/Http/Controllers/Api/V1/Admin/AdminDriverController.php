<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\City;
use App\Models\DriverJoinRequest;
use App\Models\DriverProfile;
use App\Models\DriverProfileChangeRequest;
use App\Models\DriverReview;
use App\Models\Order;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminDriverController extends BaseAdminController
{
    /**
     * Save an uploaded image file or base64 data URL to public/uploads/drivers/.
     */
    private function saveDriverFile(Request $request, string $field, string $prefix): ?string
    {
        $dir = public_path('uploads/drivers');
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        if ($request->hasFile($field)) {
            $file = $request->file($field);
            if (! $file->isValid()) {
                return null;
            }
            $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');
            if (! in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                $ext = 'jpg';
            }
            $name = $prefix . '_' . time() . '_' . Str::random(6) . '.' . $ext;
            $file->move($dir, $name);
            return url('uploads/drivers/' . $name);
        }

        $dataUrl = $request->input($field . '_base64');
        if (
            is_string($dataUrl)
            && str_contains($dataUrl, ',')
            && preg_match('/^data:image\/(jpeg|jpg|png|webp);base64,/', $dataUrl, $matches)
        ) {
            [, $encoded] = explode(',', $dataUrl, 2);
            $bytes = base64_decode($encoded, true);
            if (
                $bytes !== false
                && strlen($bytes) > 0
                && strlen($bytes) <= 6 * 1024 * 1024
                && @getimagesizefromstring($bytes) !== false
            ) {
                $ext = $matches[1] === 'jpeg' ? 'jpg' : $matches[1];
                $name = $prefix . '_' . time() . '_' . Str::random(6) . '.' . $ext;
                file_put_contents($dir . DIRECTORY_SEPARATOR . $name, $bytes);
                return url('uploads/drivers/' . $name);
            }
        }

        return null;
    }

    /**
     * PUBLIC: Submit a new driver join request from the storefront.
     */
    public function submitJoinRequest(Request $request): JsonResponse
    {
        $data = $request->validate([
            'full_name' => 'required|string|max:150',
            'father_name' => 'nullable|string|max:150',
            'email' => 'required|email|max:160',
            'phone' => 'required|string|max:40',
            'password' => 'required|string|min:6',
            'city_id' => 'nullable|integer|exists:cities,id',
            'address' => 'nullable|string|max:300',
            'cnic_number' => 'required|string|max:40',
            'licence_number' => 'required|string|max:60',
            'vehicle_type' => 'required|in:bike,bicycle,car,rickshaw',
            'vehicle_number' => 'nullable|string|max:60',
            'emergency_contact_name' => 'nullable|string|max:120',
            'emergency_contact_phone' => 'nullable|string|max:40',
            'nic_front' => 'required|image|mimes:jpg,jpeg,png,webp|max:4096',
            'nic_back' => 'required|image|mimes:jpg,jpeg,png,webp|max:4096',
            'licence' => 'required|image|mimes:jpg,jpeg,png,webp|max:4096',
            'bike_document' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'plate_photo' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'live_photo' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'live_photo_base64' => 'nullable|string',
        ]);

        if (User::where('email', $data['email'])->exists()) {
            return $this->errorResponse('An account with this email already exists.', null, 422);
        }

        if (DriverJoinRequest::where('email', $data['email'])->where('status', 'pending')->exists()) {
            return $this->errorResponse('A pending application with this email is already under review.', null, 422);
        }

        $nicFront = $this->saveDriverFile($request, 'nic_front', 'nic_front');
        $nicBack = $this->saveDriverFile($request, 'nic_back', 'nic_back');
        $licence = $this->saveDriverFile($request, 'licence', 'licence');
        $bikeDoc = $this->saveDriverFile($request, 'bike_document', 'bike_doc');
        $platePhoto = $this->saveDriverFile($request, 'plate_photo', 'plate_photo');
        $livePhoto = $this->saveDriverFile($request, 'live_photo', 'live_photo');

        if (! $livePhoto) {
            return $this->errorResponse('A live camera photo is required. Please capture your photo using your camera.', null, 422);
        }

        $joinRequest = DriverJoinRequest::create([
            'full_name' => $data['full_name'],
            'father_name' => $data['father_name'] ?? null,
            'email' => $data['email'],
            'phone' => $data['phone'],
            'password_hash' => Hash::make($data['password']),
            'city_id' => $data['city_id'] ?? City::first()?->id,
            'address' => $data['address'] ?? null,
            'cnic_number' => $data['cnic_number'],
            'licence_number' => $data['licence_number'],
            'vehicle_type' => $data['vehicle_type'],
            'vehicle_number' => $data['vehicle_number'] ?? null,
            'emergency_contact_name' => $data['emergency_contact_name'] ?? null,
            'emergency_contact_phone' => $data['emergency_contact_phone'] ?? null,
            'nic_front_path' => $nicFront,
            'nic_back_path' => $nicBack,
            'licence_path' => $licence,
            'bike_document_path' => $bikeDoc,
            'plate_photo_path' => $platePhoto,
            'live_photo_path' => $livePhoto,
            'status' => 'pending',
        ]);

        return $this->successResponse([
            'id' => $joinRequest->id,
            'status' => $joinRequest->status,
            'full_name' => $joinRequest->full_name,
        ], 'Your rider application has been submitted! Our team will review your documents shortly.', 201);
    }

    /**
     * ADMIN: List driver join requests (filtered by status).
     */
    public function listRequests(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $status = $request->query('status', 'pending');
        $query = DriverJoinRequest::with('city:id,name', 'reviewer:id,name')->latest();

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        $requests = $query->get();

        $counts = [
            'pending' => DriverJoinRequest::where('status', 'pending')->count(),
            'approved' => DriverJoinRequest::where('status', 'approved')->count(),
            'rejected' => DriverJoinRequest::where('status', 'rejected')->count(),
        ];

        return $this->successResponse([
            'requests' => $requests,
            'counts' => $counts,
        ], 'Driver join requests retrieved.');
    }

    /**
     * ADMIN: Approve or Reject a driver join request.
     */
    public function reviewRequest(Request $request, DriverJoinRequest $joinRequest): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $data = $request->validate([
            'action' => 'required|in:approve,reject',
            'admin_note' => 'nullable|string|max:500',
        ]);

        if ($joinRequest->status !== 'pending') {
            return $this->errorResponse('This application has already been reviewed.', null, 422);
        }

        if ($data['action'] === 'reject') {
            $joinRequest->update([
                'status' => 'rejected',
                'admin_note' => $data['admin_note'] ?? null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            return $this->successResponse($joinRequest->fresh(), 'Driver application rejected.');
        }

        if (User::where('email', $joinRequest->email)->exists()) {
            return $this->errorResponse('An account with this email already exists.', null, 422);
        }

        $driver = DB::transaction(function () use ($joinRequest, $data, $request) {
            $user = User::create([
                'name' => $joinRequest->full_name,
                'email' => $joinRequest->email,
                'phone' => $joinRequest->phone,
                'role' => 'rider',
                'city_id' => $joinRequest->city_id ?? City::first()?->id,
                'is_active' => true,
                'is_online' => false,
                'phone_verified_at' => now(),
                'password' => $joinRequest->password_hash,
            ]);

            DriverProfile::create([
                'user_id' => $user->id,
                'full_name' => $joinRequest->full_name,
                'father_name' => $joinRequest->father_name,
                'cnic_number' => $joinRequest->cnic_number,
                'licence_number' => $joinRequest->licence_number,
                'vehicle_type' => $joinRequest->vehicle_type,
                'vehicle_number' => $joinRequest->vehicle_number,
                'address' => $joinRequest->address,
                'emergency_contact_name' => $joinRequest->emergency_contact_name,
                'emergency_contact_phone' => $joinRequest->emergency_contact_phone,
                'nic_front_path' => $joinRequest->nic_front_path,
                'nic_back_path' => $joinRequest->nic_back_path,
                'licence_path' => $joinRequest->licence_path,
                'bike_document_path' => $joinRequest->bike_document_path,
                'plate_photo_path' => $joinRequest->plate_photo_path,
                'live_photo_path' => $joinRequest->live_photo_path,
                'approved_at' => now(),
            ]);

            $joinRequest->update([
                'status' => 'approved',
                'admin_note' => $data['admin_note'] ?? null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
                'created_user_id' => $user->id,
            ]);

            return $user;
        });

        return $this->successResponse($driver, 'Driver approved and rider account created.');
    }

    /**
     * ADMIN: Table list of all drivers.
     */
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $search = trim((string) $request->query('search', ''));
        $online = $request->query('online', 'all');

        $query = User::where('role', 'rider')->with('city:id,name');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if ($online === 'online') {
            $query->where('is_online', true);
        } elseif ($online === 'offline') {
            $query->where('is_online', false);
        }

        $users = $query->orderByDesc('is_online')->orderBy('name')->get();
        $profiles = DriverProfile::with('package:id,name,slug,price,duration_days')
            ->whereIn('user_id', $users->pluck('id'))
            ->get()
            ->keyBy('user_id');

        $drivers = $users->map(function ($d) use ($profiles) {
            $profile = $profiles->get($d->id);
            $avgRating = DriverReview::where('driver_id', $d->id)->avg('rating');
            return [
                'id' => $d->id,
                'name' => $profile?->full_name ?? $d->name,
                'email' => $d->email,
                'phone' => $d->phone,
                'city' => $d->city?->name,
                'vehicle_type' => $profile?->vehicle_type ?? 'bike',
                'vehicle_number' => $profile?->vehicle_number,
                'cnic_number' => $profile?->cnic_number,
                'package_id' => $profile?->package_id,
                'package' => $profile?->package ? [
                    'id' => $profile->package->id,
                    'name' => $profile->package->name,
                    'slug' => $profile->package->slug,
                    'price' => (float) $profile->package->price,
                    'duration_days' => (int) $profile->package->duration_days,
                ] : null,
                'live_photo_path' => $profile?->live_photo_path,
                'has_documents' => (bool) ($profile?->nic_front_path || $profile?->licence_path),
                'is_online' => (bool) $d->is_online,
                'is_active' => (bool) $d->is_active,
                'allow_direct_payment' => (bool) ($profile?->allow_direct_payment ?? false),
                'rating' => $avgRating ? round((float) $avgRating, 1) : null,
                'active_orders' => Order::where('rider_id', $d->id)->whereIn('status', Order::ACTIVE_STATUSES)->count(),
                'delivered_orders' => Order::where('rider_id', $d->id)->where('status', 'delivered')->count(),
                'created_at' => $d->created_at?->toDateString(),
            ];
        })->values();

        return $this->successResponse($drivers, 'Drivers retrieved.');
    }

    /**
     * ADMIN: Full driver detail page (profile, documents, orders, reviews).
     */
    public function show(Request $request, User $user): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        if ($user->role !== 'rider') {
            return $this->errorResponse('User is not a delivery driver.', null, 404);
        }

        $user->load('city:id,name');
        $profile = DriverProfile::where('user_id', $user->id)->first();
        $recentOrders = Order::where('rider_id', $user->id)
            ->with('restaurant:id,name')
            ->latest()
            ->limit(15)
            ->get(['id', 'order_number', 'restaurant_id', 'status', 'total_amount', 'delivery_area', 'placed_at', 'delivered_at']);
        $reviews = DriverReview::where('driver_id', $user->id)
            ->with('customer:id,name', 'order:id,order_number')
            ->latest()
            ->get();

        $avgRating = $reviews->avg('rating');

        return $this->successResponse([
            'id' => $user->id,
            'name' => $profile?->full_name ?? $user->name,
            'father_name' => $profile?->father_name,
            'email' => $user->email,
            'phone' => $user->phone,
            'city' => $user->city?->name,
            'address' => $profile?->address,
            'cnic_number' => $profile?->cnic_number,
            'licence_number' => $profile?->licence_number,
            'vehicle_type' => $profile?->vehicle_type ?? 'bike',
            'vehicle_number' => $profile?->vehicle_number,
            'emergency_contact_name' => $profile?->emergency_contact_name,
            'emergency_contact_phone' => $profile?->emergency_contact_phone,
            'documents' => [
                'nic_front' => $profile?->nic_front_path,
                'nic_back' => $profile?->nic_back_path,
                'licence' => $profile?->licence_path,
                'live_photo' => $profile?->live_photo_path,
            ],
            'is_online' => (bool) $user->is_online,
            'is_active' => (bool) $user->is_active,
            'allow_direct_payment' => (bool) ($profile?->allow_direct_payment ?? false),
            'payment_settings' => $profile?->payment_settings ?? [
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
            'approved_at' => $profile?->approved_at?->toDateTimeString(),
            'created_at' => $user->created_at?->toDateTimeString(),
            'stats' => [
                'active_orders' => Order::where('rider_id', $user->id)->whereIn('status', Order::ACTIVE_STATUSES)->count(),
                'delivered_orders' => Order::where('rider_id', $user->id)->where('status', 'delivered')->count(),
                'cancelled_orders' => Order::where('rider_id', $user->id)->where('status', 'cancelled')->count(),
                'avg_rating' => $avgRating ? round((float) $avgRating, 1) : null,
                'reviews_count' => $reviews->count(),
            ],
            'recent_orders' => $recentOrders,
            'reviews' => $reviews,
        ], 'Driver details retrieved.');
    }

    /**
     * ADMIN: Add a new deliveryman directly (with documents + live photo).
     */
    public function store(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $data = $request->validate([
            'full_name' => 'required|string|max:150',
            'father_name' => 'nullable|string|max:150',
            'email' => 'required|email|unique:users,email',
            'phone' => 'required|string|max:40',
            'password' => 'required|string|min:6',
            'city_id' => 'nullable|integer|exists:cities,id',
            'address' => 'nullable|string|max:300',
            'cnic_number' => 'nullable|string|max:40',
            'licence_number' => 'nullable|string|max:60',
            'vehicle_type' => 'nullable|in:bike,bicycle,car,rickshaw',
            'vehicle_number' => 'nullable|string|max:60',
            'emergency_contact_name' => 'nullable|string|max:120',
            'emergency_contact_phone' => 'nullable|string|max:40',
            'nic_front' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'nic_back' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'licence' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'live_photo' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'live_photo_base64' => 'nullable|string',
        ]);

        $nicFront = $this->saveDriverFile($request, 'nic_front', 'nic_front');
        $nicBack = $this->saveDriverFile($request, 'nic_back', 'nic_back');
        $licence = $this->saveDriverFile($request, 'licence', 'licence');
        $livePhoto = $this->saveDriverFile($request, 'live_photo', 'live_photo');

        $driver = DB::transaction(function () use ($data, $nicFront, $nicBack, $licence, $livePhoto) {
            $user = User::create([
                'name' => $data['full_name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'role' => 'rider',
                'city_id' => $data['city_id'] ?? City::first()?->id,
                'is_active' => true,
                'is_online' => true,
                'phone_verified_at' => now(),
                'password' => Hash::make($data['password']),
            ]);

            DriverProfile::create([
                'user_id' => $user->id,
                'full_name' => $data['full_name'],
                'father_name' => $data['father_name'] ?? null,
                'cnic_number' => $data['cnic_number'] ?? null,
                'licence_number' => $data['licence_number'] ?? null,
                'vehicle_type' => $data['vehicle_type'] ?? 'bike',
                'vehicle_number' => $data['vehicle_number'] ?? null,
                'address' => $data['address'] ?? null,
                'emergency_contact_name' => $data['emergency_contact_name'] ?? null,
                'emergency_contact_phone' => $data['emergency_contact_phone'] ?? null,
                'nic_front_path' => $nicFront,
                'nic_back_path' => $nicBack,
                'licence_path' => $licence,
                'live_photo_path' => $livePhoto,
                'approved_at' => now(),
            ]);

            return $user;
        });

        return $this->successResponse($driver, 'Deliveryman added successfully.', 201);
    }

    public function toggleOnline(Request $request, User $user): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        if ($user->role !== 'rider') {
            return $this->errorResponse('User is not a driver.', null, 422);
        }

        $user->update(['is_online' => ! $user->is_online]);

        return $this->successResponse(
            ['id' => $user->id, 'is_online' => (bool) $user->is_online],
            $user->is_online ? 'Driver set online.' : 'Driver set offline.'
        );
    }

    public function reviews(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $reviews = DriverReview::with([
            'driver:id,name,phone',
            'customer:id,name',
            'order:id,order_number',
        ])
            ->latest()
            ->get();

        return $this->successResponse($reviews, 'Driver reviews retrieved.');
    }

    /**
     * ADMIN: List profile edit/change requests submitted by approved drivers.
     */
    public function listChangeRequests(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $status = $request->query('status', 'pending');
        $query = DriverProfileChangeRequest::with(['driver:id,name,email,phone', 'reviewer:id,name'])
            ->latest();

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        $requests = $query->get();

        return $this->successResponse([
            'requests' => $requests,
            'counts' => [
                'pending' => DriverProfileChangeRequest::where('status', 'pending')->count(),
                'approved' => DriverProfileChangeRequest::where('status', 'approved')->count(),
                'rejected' => DriverProfileChangeRequest::where('status', 'rejected')->count(),
            ],
        ], 'Driver profile change requests retrieved.');
    }

    /**
     * ADMIN: Approve (and auto-apply for text fields) or reject a driver profile change request.
     */
    public function reviewChangeRequest(Request $request, DriverProfileChangeRequest $changeRequest): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $data = $request->validate([
            'action' => 'required|in:approve,reject',
            'admin_note' => 'nullable|string|max:500',
        ]);

        if ($changeRequest->status !== 'pending') {
            return $this->errorResponse('This request has already been reviewed.', null, 422);
        }

        if ($data['action'] === 'approve') {
            $driver = User::find($changeRequest->driver_id);
            $profile = DriverProfile::where('user_id', $changeRequest->driver_id)->first();

            if ($driver && $changeRequest->field_name === 'phone') {
                $driver->update(['phone' => $changeRequest->requested_value]);
            } elseif ($profile && in_array($changeRequest->field_name, [
                'address', 'cnic_number', 'licence_number', 'vehicle_type',
                'vehicle_number', 'emergency_contact_name', 'emergency_contact_phone',
            ], true)) {
                $profile->update([$changeRequest->field_name => $changeRequest->requested_value]);
            }
        }

        $changeRequest->update([
            'status' => $data['action'] === 'approve' ? 'approved' : 'rejected',
            'admin_note' => $data['admin_note'] ?? null,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        return $this->successResponse(
            $changeRequest->fresh(['driver:id,name,email,phone', 'reviewer:id,name']),
            $data['action'] === 'approve'
                ? 'Change request approved.'
                : 'Change request rejected.'
        );
    }

    /**
     * ADMIN: Toggle allow_direct_payment and/or save bank/wallet/QR payment details for a driver.
     */
    public function updatePaymentSettings(Request $request, User $user): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        if ($user->role !== 'rider') {
            return $this->errorResponse('User is not a delivery driver.', null, 404);
        }

        $data = $request->validate([
            'allow_direct_payment' => 'sometimes|boolean',
            'payment_settings' => 'sometimes|array',
        ]);

        $profile = DriverProfile::firstOrCreate(
            ['user_id' => $user->id],
            ['full_name' => $user->name, 'vehicle_type' => 'bike']
        );

        $updates = [];
        if (array_key_exists('allow_direct_payment', $data)) {
            $updates['allow_direct_payment'] = (bool) $data['allow_direct_payment'];
        }
        if (isset($data['payment_settings'])) {
            $updates['payment_settings'] = array_merge($profile->payment_settings ?? [], $data['payment_settings']);
        }

        if (! empty($updates)) {
            $profile->update($updates);
        }

        return $this->successResponse([
            'id' => $user->id,
            'allow_direct_payment' => (bool) $profile->allow_direct_payment,
            'payment_settings' => $profile->payment_settings ?? [],
        ], 'Driver direct payment settings updated.');
    }

    /**
     * ADMIN: Upload a QR code image for a driver's direct payment method.
     */
    public function uploadPaymentQr(Request $request, User $user): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        if ($user->role !== 'rider') {
            return $this->errorResponse('User is not a delivery driver.', null, 404);
        }

        $request->validate([
            'image' => 'required|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $url = $this->saveDriverFile($request, 'image', 'driver_qr_' . $user->id);
        if (! $url) {
            return $this->errorResponse('Failed to upload QR image.', null, 422);
        }

        return $this->successResponse(['url' => $url], 'QR code image uploaded.');
    }
}
