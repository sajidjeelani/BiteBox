<?php

namespace App\Http\Controllers\Api\V1\Driver;

use App\Http\Controllers\Api\V1\BaseApiController;
use App\Models\DriverCashCollection;
use App\Models\DriverProfile;
use App\Models\DriverProfileChangeRequest;
use App\Models\DriverReview;
use App\Models\Order;
use App\Models\OrderStatusLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DriverPanelController extends BaseApiController
{
    private function ensureRider(Request $request): ?JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->role !== 'rider') {
            return $this->errorResponse('Forbidden: Driver account access only.', null, 403);
        }

        return null;
    }

    private function formatDriverOrder(Order $o): array
    {
        return [
            'id' => $o->id,
            'order_number' => $o->order_number,
            'status' => $o->status,
            'status_label' => Order::STATUS_LABELS[$o->status] ?? ucfirst($o->status),
            'driver_status' => $o->driver_status,
            'driver_status_label' => $o->driver_status
                ? (Order::DRIVER_STATUS_LABELS[$o->driver_status] ?? ucfirst(str_replace('_', ' ', $o->driver_status)))
                : null,
            'driver_status_updated_at' => $o->driver_status_updated_at?->toIso8601String(),
            'payment_method' => $o->payment_method,
            'payment_status' => $o->payment_status,
            'subtotal' => (float) $o->subtotal,
            'delivery_fee' => (float) $o->delivery_fee,
            'total_amount' => (float) $o->total_amount,
            'customer_notes' => $o->customer_notes,
            'placed_at' => $o->placed_at?->toIso8601String(),
            'pickup_time' => $o->pickup_time?->toIso8601String(),
            'delivered_at' => $o->delivered_at?->toIso8601String(),
            'restaurant' => $o->restaurant ? [
                'id' => $o->restaurant->id,
                'name' => $o->restaurant->name,
                'phone' => $o->restaurant->phone,
                'area' => $o->restaurant->primaryBranch?->area,
                'address' => $o->restaurant->primaryBranch?->address,
            ] : null,
            'customer' => [
                'name' => $o->delivery_recipient_name ?: ($o->customer?->name ?? 'Customer'),
                'phone' => $o->delivery_phone ?: ($o->customer?->phone ?? null),
                'address' => $o->delivery_address,
                'area' => $o->delivery_area,
                'landmark' => $o->delivery_landmark,
            ],
            'items' => $o->items->map(fn ($i) => [
                'id' => $i->id,
                'item_name' => $i->item_name,
                'quantity' => (int) $i->quantity,
                'unit_price' => (float) $i->unit_price,
                'total_price' => (float) $i->total_price,
                'selected_options' => $i->selected_options,
            ])->values(),
        ];
    }

    public function dashboard(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $user = $request->user()->load('city:id,name');
        $profile = DriverProfile::with('package:id,name,slug,price,duration_days,commission_rate,max_limit,max_orders,max_menu_items,web_portal_access,order_notifications,cod_payout_label,digital_payout_days,is_trial,requires_cnic,description,features')
            ->where('user_id', $user->id)
            ->first();

        $todayStart = Carbon::now()->startOfDay();

        $activeCount = Order::where('rider_id', $user->id)
            ->whereIn('status', Order::ACTIVE_STATUSES)
            ->count();

        $deliveredToday = Order::where('rider_id', $user->id)
            ->where('status', 'delivered')
            ->where('delivered_at', '>=', $todayStart)
            ->count();

        $totalDelivered = Order::where('rider_id', $user->id)
            ->where('status', 'delivered')
            ->count();

        $codToday = (float) Order::where('rider_id', $user->id)
            ->where('status', 'delivered')
            ->where('payment_method', 'cod')
            ->where('delivered_at', '>=', $todayStart)
            ->selectRaw('COALESCE(SUM(CASE WHEN total_amount > COALESCE(delivery_fee, 0) THEN total_amount - COALESCE(delivery_fee, 0) ELSE 0 END), 0) as net_cod')
            ->value('net_cod');

        $cashInHand = DriverCashCollection::cashInHandForDriver($user->id);

        $totalEarning = (float) Order::where('rider_id', $user->id)
            ->where('status', 'delivered')
            ->sum('delivery_fee');

        $todayEarning = (float) Order::where('rider_id', $user->id)
            ->where('status', 'delivered')
            ->where('delivered_at', '>=', $todayStart)
            ->sum('delivery_fee');

        $avgRating = DriverReview::where('driver_id', $user->id)->avg('rating');
        $reviewsCount = DriverReview::where('driver_id', $user->id)->count();

        $activeOrders = Order::with(['items', 'restaurant.primaryBranch', 'customer:id,name,phone'])
            ->where('rider_id', $user->id)
            ->whereIn('status', Order::ACTIVE_STATUSES)
            ->latest('placed_at')
            ->limit(10)
            ->get()
            ->map(fn ($o) => $this->formatDriverOrder($o));

        // Daily earning chart (last 14 days, delivery_fee from delivered orders)
        $dailyRows = Order::where('rider_id', $user->id)
            ->where('status', 'delivered')
            ->where('delivered_at', '>=', Carbon::now()->subDays(13)->startOfDay())
            ->get(['delivered_at', 'delivery_fee'])
            ->groupBy(fn ($o) => Carbon::parse($o->delivered_at)->format('Y-m-d'));

        $dailyChart = [];
        for ($i = 13; $i >= 0; $i--) {
            $d = Carbon::now()->subDays($i);
            $key = $d->format('Y-m-d');
            $group = $dailyRows->get($key);
            $dailyChart[] = [
                'label' => $d->format('M j'),
                'amount' => $group ? round((float) $group->sum('delivery_fee'), 2) : 0,
                'orders' => $group ? $group->count() : 0,
            ];
        }

        // Monthly earning chart (last 6 months, delivery_fee from delivered orders)
        $monthlyRows = Order::where('rider_id', $user->id)
            ->where('status', 'delivered')
            ->where('delivered_at', '>=', Carbon::now()->subMonths(5)->startOfMonth())
            ->get(['delivered_at', 'delivery_fee'])
            ->groupBy(fn ($o) => Carbon::parse($o->delivered_at)->format('Y-m'));

        $monthlyChart = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = Carbon::now()->subMonths($i);
            $key = $m->format('Y-m');
            $group = $monthlyRows->get($key);
            $monthlyChart[] = [
                'label' => $m->format('M Y'),
                'amount' => $group ? round((float) $group->sum('delivery_fee'), 2) : 0,
                'orders' => $group ? $group->count() : 0,
            ];
        }

        return $this->successResponse([
            'driver' => [
                'id' => $user->id,
                'name' => $profile?->full_name ?: $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'city' => $user->city?->name,
                'is_online' => (bool) $user->is_online,
                'vehicle_type' => $profile?->vehicle_type ?? 'bike',
                'vehicle_number' => $profile?->vehicle_number,
                'live_photo_path' => $profile?->live_photo_path,
                'package' => $profile?->package,
                'package_assigned_at' => $profile?->package_assigned_at?->toDateString(),
            ],
            'stats' => [
                'active_orders' => $activeCount,
                'delivered_today' => $deliveredToday,
                'total_delivered' => $totalDelivered,
                'cod_collected_today' => $codToday,
                'cash_in_hand' => $cashInHand,
                'total_earning' => round($totalEarning, 2),
                'today_earning' => round($todayEarning, 2),
                'avg_rating' => $avgRating ? round((float) $avgRating, 1) : null,
                'reviews_count' => $reviewsCount,
            ],
            'earnings_chart' => [
                'daily' => $dailyChart,
                'monthly' => $monthlyChart,
            ],
            'active_orders' => $activeOrders,
        ], 'Driver dashboard retrieved.');
    }

    public function toggleOnline(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $user = $request->user();
        $user->update(['is_online' => ! $user->is_online]);

        return $this->successResponse([
            'is_online' => (bool) $user->is_online,
        ], $user->is_online ? 'You are now Online and ready for deliveries.' : 'You are now Offline.');
    }

    public function orders(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $user = $request->user();
        $scope = $request->query('scope', 'active'); // active | delivered | cancelled | all

        $query = Order::with(['items', 'restaurant.primaryBranch', 'customer:id,name,phone'])
            ->where('rider_id', $user->id)
            ->latest('placed_at');

        if ($scope === 'active') {
            $query->whereIn('status', Order::ACTIVE_STATUSES);
        } elseif ($scope === 'history') {
            $query->whereIn('status', ['delivered', 'cancelled']);
        } elseif ($scope === 'delivered') {
            $query->where('status', 'delivered');
        } elseif ($scope === 'cancelled') {
            $query->where('status', 'cancelled');
        }

        $orders = $query->limit(100)->get()->map(fn ($o) => $this->formatDriverOrder($o));

        return $this->successResponse($orders, 'Driver orders retrieved.');
    }

    public function showOrder(Request $request, Order $order): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        if ((int) $order->rider_id !== (int) $request->user()->id) {
            return $this->errorResponse('This order is not assigned to your account.', null, 403);
        }

        $order->load(['items', 'restaurant.primaryBranch', 'customer:id,name,phone', 'statusLogs']);

        $payload = $this->formatDriverOrder($order);
        $payload['status_logs'] = $order->statusLogs->sortByDesc('created_at')->values()->map(fn ($log) => [
            'id' => $log->id,
            'to_status' => $log->status,
            'note' => $log->note,
            'created_at' => $log->created_at?->toIso8601String(),
        ]);

        return $this->successResponse($payload, 'Order detail retrieved.');
    }

    public function updateOrderStatus(Request $request, Order $order): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        if ((int) $order->rider_id !== (int) $request->user()->id) {
            return $this->errorResponse('This order is not assigned to your account.', null, 403);
        }

        $data = $request->validate([
            'status' => 'required|in:at_restaurant,leaving_restaurant,ready_for_pickup,out_for_delivery,delivered',
        ]);

        if (in_array($order->status, ['delivered', 'cancelled'], true)) {
            return $this->errorResponse('This order is already completed or cancelled.', null, 422);
        }

        // Normalize legacy values if sent by an older client
        $driverStatus = match ($data['status']) {
            'ready_for_pickup' => 'at_restaurant',
            'out_for_delivery' => 'leaving_restaurant',
            default => $data['status'],
        };

        $updates = [
            'driver_status' => $driverStatus,
            'driver_status_updated_at' => now(),
        ];

        // At Restaurant only updates driver_status (does NOT overwrite orders.status).
        // Leaving Restaurant sets orders.status to 'out_for_delivery' (displayed as "Picked Up" everywhere) and records pickup_time.
        // Delivered marks the order as delivered everywhere.
        if ($driverStatus === 'leaving_restaurant') {
            $updates['status'] = 'out_for_delivery';
            if (! $order->pickup_time) {
                $updates['pickup_time'] = now();
            }
        }
        if ($driverStatus === 'delivered') {
            $updates['status'] = 'delivered';
            $updates['delivered_at'] = now();
            if ($order->payment_method === 'cod') {
                $updates['payment_status'] = 'collected';
            }
        }

        $order->update($updates);

        if (isset($updates['status'])) {
            $freshOrder = $order->fresh();
            \App\Services\OrderEmailService::notifyOrderEvent($freshOrder, $updates['status']);
            if ($updates['status'] === 'delivered') {
                app(\App\Services\ReferralService::class)->handleOrderDelivered($freshOrder);
            }
        }

        $cashInHand = null;
        if ($driverStatus === 'delivered') {
            $cashInHand = DriverCashCollection::cashInHandForDriver($request->user()->id);
        }

        $noteMap = [
            'at_restaurant' => 'Driver update: At Restaurant (waiting to pick up order).',
            'leaving_restaurant' => 'Driver update: Leaving Restaurant — order status set to Picked Up.',
            'delivered' => 'Driver marked the order as Delivered.',
        ];

        $msgMap = [
            'at_restaurant' => 'Driver status updated: At Restaurant.',
            'leaving_restaurant' => 'Driver status updated: Leaving Restaurant (Order marked Picked Up).',
            'delivered' => 'Order marked as Delivered! Total Cash in Hand: Rs. ' . number_format((float) $cashInHand, 0),
        ];

        OrderStatusLog::create([
            'order_id' => $order->id,
            'status' => $updates['status'] ?? $order->status,
            'changed_by' => $request->user()->id,
            'note' => $noteMap[$driverStatus] ?? 'Driver updated status.',
            'created_at' => now(),
        ]);

        $order->load(['items', 'restaurant.primaryBranch', 'customer:id,name,phone']);

        $payload = $this->formatDriverOrder($order);
        if ($cashInHand !== null) {
            $payload['cash_in_hand'] = $cashInHand;
        }

        return $this->successResponse(
            $payload,
            $msgMap[$driverStatus] ?? 'Driver status updated.'
        );
    }

    public function profile(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $user = $request->user()->load('city:id,name');
        $profile = DriverProfile::with('package:id,name,slug,price,duration_days,commission_rate,max_limit,description,features')
            ->where('user_id', $user->id)
            ->first();

        $changeRequests = DriverProfileChangeRequest::where('driver_id', $user->id)
            ->latest()
            ->limit(25)
            ->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'field_name' => $r->field_name,
                'current_value' => $r->current_value,
                'requested_value' => $r->requested_value,
                'reason' => $r->reason,
                'status' => $r->status,
                'admin_note' => $r->admin_note,
                'created_at' => $r->created_at?->toIso8601String(),
                'reviewed_at' => $r->reviewed_at?->toIso8601String(),
            ]);

        return $this->successResponse([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'city' => $user->city?->name,
                'is_online' => (bool) $user->is_online,
                'created_at' => $user->created_at?->toDateString(),
            ],
            'profile' => $profile,
            'is_approved' => (bool) ($profile?->approved_at || $user->is_active),
            'documents_locked' => (bool) ($profile?->live_photo_path || $profile?->nic_front_path || $profile?->licence_path),
            'change_requests' => $changeRequests,
        ], 'Driver profile retrieved.');
    }

    /**
     * After admin approval, driver may ONLY update their name and email directly.
     * Any other changes (phone, vehicle, documents, live photo, etc.) must go through a change request.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $user = $request->user();

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|max:150|unique:users,email,' . $user->id,
        ]);

        $user->update([
            'name' => trim($data['name']),
            'email' => strtolower(trim($data['email'])),
        ]);

        $profile = DriverProfile::where('user_id', $user->id)->first();
        if ($profile) {
            $profile->update(['full_name' => trim($data['name'])]);
        }

        return $this->successResponse([
            'name' => $user->name,
            'email' => $user->email,
        ], 'Name and email updated successfully.');
    }

    /**
     * Submit a request to Super Admin to update locked fields or documents.
     */
    public function submitChangeRequest(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $user = $request->user();
        $profile = DriverProfile::where('user_id', $user->id)->first();

        $data = $request->validate([
            'field_name' => 'required|in:phone,address,cnic_number,licence_number,vehicle_type,vehicle_number,emergency_contact_name,emergency_contact_phone,live_photo,documents,other',
            'requested_value' => 'required|string|max:500',
            'reason' => 'nullable|string|max:500',
        ]);

        $currentValue = match ($data['field_name']) {
            'phone' => $user->phone,
            'address' => $profile?->address,
            'cnic_number' => $profile?->cnic_number,
            'licence_number' => $profile?->licence_number,
            'vehicle_type' => $profile?->vehicle_type,
            'vehicle_number' => $profile?->vehicle_number,
            'emergency_contact_name' => $profile?->emergency_contact_name,
            'emergency_contact_phone' => $profile?->emergency_contact_phone,
            'live_photo' => $profile?->live_photo_path ? 'Uploaded (Locked)' : 'Not uploaded',
            'documents' => 'Verification Documents (Locked)',
            default => null,
        };

        $req = DriverProfileChangeRequest::create([
            'driver_id' => $user->id,
            'field_name' => $data['field_name'],
            'current_value' => $currentValue,
            'requested_value' => trim($data['requested_value']),
            'reason' => isset($data['reason']) ? trim($data['reason']) : null,
            'status' => 'pending',
        ]);

        return $this->successResponse($req, 'Your edit request has been sent to Super Admin for review.', 201);
    }

    public function reviews(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $user = $request->user();
        $reviews = DriverReview::with(['customer:id,name', 'order:id,order_number'])
            ->where('driver_id', $user->id)
            ->latest()
            ->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'rating' => (int) $r->rating,
                'comment' => $r->comment,
                'customer_name' => $r->customer?->name ?? 'Customer',
                'order_number' => $r->order?->order_number,
                'created_at' => $r->created_at?->toDateString(),
            ]);

        $avgRating = $reviews->avg('rating');

        return $this->successResponse([
            'avg_rating' => $avgRating ? round((float) $avgRating, 1) : null,
            'count' => $reviews->count(),
            'reviews' => $reviews->values(),
        ], 'Driver reviews retrieved.');
    }

    /**
     * GET /api/v1/driver/payments — Driver views their own payment settings & QR codes.
     */
    public function payments(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $user = $request->user();
        $profile = DriverProfile::where('user_id', $user->id)->first();

        return $this->successResponse([
            'allow_direct_payment' => (bool) ($profile?->allow_direct_payment ?? false),
            'payment_settings' => $profile?->payment_settings ?? [
                'cod_enabled' => true,
                'easypaisa_enabled' => false,
                'easypaisa_account_title' => '',
                'easypaisa_number' => '',
                'easypaisa_qr_url' => '',
                'jazzcash_enabled' => false,
                'jazzcash_account_title' => '',
                'jazzcash_number' => '',
                'jazzcash_qr_url' => '',
                'bank_enabled' => false,
                'bank_name' => '',
                'bank_account_title' => '',
                'bank_iban' => '',
                'bank_qr_url' => '',
                'payment_instructions' => '',
            ],
        ], 'Driver payment settings retrieved.');
    }

    /**
     * PUT /api/v1/driver/payments — Driver updates their own account details & QR URLs.
     * Note: allow_direct_payment remains strictly controlled by Super Admin.
     */
    public function updatePayments(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $user = $request->user();
        $data = $request->validate([
            'payment_settings' => 'required|array',
        ]);

        $profile = DriverProfile::firstOrCreate(
            ['user_id' => $user->id],
            ['full_name' => $user->name, 'vehicle_type' => 'bike']
        );

        $current = $profile->payment_settings ?? [];
        $updated = array_merge($current, $data['payment_settings']);
        $profile->update(['payment_settings' => $updated]);

        return $this->successResponse([
            'allow_direct_payment' => (bool) $profile->allow_direct_payment,
            'payment_settings' => $profile->payment_settings ?? [],
        ], 'Payment settings updated successfully.');
    }

    /**
     * POST /api/v1/driver/payments/qr — Upload a scannable QR code image for driver wallet/bank.
     */
    public function uploadPaymentQr(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $request->validate([
            'image' => 'required|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);

        $dir = public_path('uploads/drivers');
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $file = $request->file('image');
        $ext = strtolower($file->getClientOriginalExtension() ?: 'png');
        if (! in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            $ext = 'png';
        }
        $name = 'driver_qr_' . $request->user()->id . '_' . time() . '_' . \Illuminate\Support\Str::random(6) . '.' . $ext;
        $file->move($dir, $name);
        $url = url('uploads/drivers/' . $name);

        return $this->successResponse(['url' => $url], 'QR code image uploaded.');
    }

    /**
     * POST /api/v1/driver/push-token — Save or clear the rider's Expo push token.
     */
    public function updatePushToken(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $data = $request->validate([
            'expo_push_token' => 'nullable|string|max:255',
        ]);

        $token = isset($data['expo_push_token']) ? trim((string) $data['expo_push_token']) : null;
        if ($token === '') {
            $token = null;
        }

        $request->user()->update(['expo_push_token' => $token]);

        return $this->successResponse([
            'saved' => $token !== null,
        ], $token ? 'Push token saved.' : 'Push token cleared.');
    }

    /**
     * POST /api/v1/driver/location — Update rider live GPS coordinates for customer ETA.
     */
    public function updateLocation(Request $request): JsonResponse
    {
        if ($denied = $this->ensureRider($request)) {
            return $denied;
        }

        $data = $request->validate([
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
        ]);

        $request->user()->update([
            'current_latitude' => $data['latitude'],
            'current_longitude' => $data['longitude'],
            'location_updated_at' => now(),
        ]);

        return $this->successResponse([
            'updated_at' => now()->toIso8601String(),
        ], 'Location updated.');
    }
}
