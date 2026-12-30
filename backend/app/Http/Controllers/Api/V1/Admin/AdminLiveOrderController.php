<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusLog;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\ExpoPushService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminLiveOrderController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'live_orders')) {
            return $denied;
        }

        $scope = $request->query('scope', 'today'); // today | all | active
        $now = Carbon::now();
        $todayStart = $now->copy()->startOfDay();

        $totalOrders = Order::count();
        $totalCancelled = Order::where('status', 'cancelled')->count();
        $todayTotal = Order::where('placed_at', '>=', $todayStart)->count();
        $todayCancelled = Order::where('placed_at', '>=', $todayStart)->where('status', 'cancelled')->count();
        $cancelledCount = $scope === 'today' ? $todayCancelled : $totalCancelled;

        $query = Order::with([
            'items',
            'customer:id,name,email,phone,client_score,phone_verified_at,email_verified_at',
            'restaurant.primaryBranch',
            'rider:id,name,phone,is_online',
            'statusLogs',
        ])->latest('placed_at');

        if ($scope === 'today') {
            $query->where('placed_at', '>=', $todayStart)
                ->whereIn('status', Order::ACTIVE_STATUSES);
        } elseif ($scope === 'active') {
            $query->whereIn('status', Order::ACTIVE_STATUSES);
        }

        if ($status = $request->query('status')) {
            if (in_array($status, Order::STATUSES, true)) {
                $query->where('status', $status);
            }
        }

        $orders = $query->limit(150)->get()->map(fn ($o) => $this->formatLiveOrder($o));

        // Online drivers list for dispatch strip above table
        $drivers = User::where('role', 'rider')
            ->orderByDesc('is_online')
            ->get(['id', 'name', 'phone', 'is_online'])
            ->map(fn ($d) => [
                'id' => $d->id,
                'name' => $d->name,
                'phone' => $d->phone,
                'is_online' => (bool) $d->is_online,
                'active_orders_count' => Order::where('rider_id', $d->id)
                    ->whereIn('status', Order::ACTIVE_STATUSES)
                    ->count(),
            ]);

        return $this->successResponse([
            'summary_line' => sprintf(
                '%s – %d Total – Today %d – Cancelled %d',
                $now->format('M j'),
                $totalOrders,
                $todayTotal,
                $cancelledCount
            ),
            'counts' => [
                'total' => $totalOrders,
                'today' => $todayTotal,
                'cancelled_today' => $todayCancelled,
                'cancelled_total' => $totalCancelled,
                'cancelled' => $cancelledCount,
            ],
            'store_status' => SystemSetting::ordersStatus(),
            'drivers' => $drivers,
            'statuses' => array_map(fn ($s) => [
                'value' => $s,
                'label' => Order::STATUS_LABELS[$s] ?? ucfirst($s),
            ], Order::STATUSES),
            'orders' => $orders,
        ], 'Live orders retrieved.');
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'orders')) {
            return $denied;
        }

        $order->load([
            'items',
            'customer:id,name,email,phone,client_score,phone_verified_at,email_verified_at',
            'restaurant.primaryBranch',
            'restaurant.menuItems:id,restaurant_id,name,price,discount_price,is_available',
            'rider:id,name,phone,is_online',
            'statusLogs',
        ]);

        $drivers = User::where('role', 'rider')->get(['id', 'name', 'phone', 'is_online']);

        return $this->successResponse([
            'order' => $this->formatLiveOrder($order),
            'restaurant_menu' => $order->restaurant?->menuItems ?? [],
            'drivers' => $drivers,
            'statuses' => array_map(fn ($s) => [
                'value' => $s,
                'label' => Order::STATUS_LABELS[$s] ?? ucfirst($s),
            ], Order::STATUSES),
        ], 'Order detail retrieved.');
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'orders')) {
            return $denied;
        }

        $data = $request->validate([
            'status' => ['required', Rule::in(Order::STATUSES)],
            'estimated_prep_minutes' => 'nullable|integer|min:5|max:180',
            'note' => 'nullable|string|max:255',
        ]);

        $updates = ['status' => $data['status']];
        if (isset($data['estimated_prep_minutes'])) {
            $updates['estimated_prep_minutes'] = (int) $data['estimated_prep_minutes'];
        }
        if ($data['status'] === 'delivered' && ! $order->delivered_at) {
            $updates['delivered_at'] = now();
            if ($order->payment_status === 'pending') {
                $updates['payment_status'] = 'collected';
            }
        }
        if ($data['status'] === 'cancelled' && ! $order->cancelled_at) {
            $updates['cancelled_at'] = now();
            app(\App\Services\PromotionService::class)->releaseCouponUsage($order);
        }

        $order->update($updates);

        OrderStatusLog::create([
            'order_id' => $order->id,
            'status' => $data['status'],
            'changed_by' => $request->user()->id,
            'note' => $data['note'] ?? 'Status updated by Super Admin',
        ]);

        $freshOrder = $order->fresh();
        \App\Services\OrderEmailService::notifyOrderEvent($freshOrder, $data['status']);
        if ($data['status'] === 'delivered') {
            app(\App\Services\ReferralService::class)->handleOrderDelivered($freshOrder);
        }

        return $this->show($request, $order);
    }

    public function assignDriver(Request $request, Order $order): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'orders')) {
            return $denied;
        }

        if ($order->status === 'delivered') {
            return $this->errorResponse('Driver cannot be changed for a delivered order.', null, 422);
        }

        $data = $request->validate([
            'rider_id' => 'nullable|integer|exists:users,id',
        ]);

        if (! empty($data['rider_id'])) {
            $driverProfile = \App\Models\DriverProfile::with('package')
                ->where('user_id', $data['rider_id'])
                ->first();
            if ($driverProfile && $driverProfile->isSubscriptionExpired()) {
                return $this->errorResponse(
                    "This rider's subscription has expired. Please renew their package or assign another rider.",
                    ['subscription_expired' => true],
                    422
                );
            }
            $pkg = $driverProfile?->package;
            if ($pkg && $pkg->max_orders !== null) {
                $monthlyRiderOrders = Order::where('rider_id', $data['rider_id'])
                    ->whereYear('created_at', now()->year)
                    ->whereMonth('created_at', now()->month)
                    ->where('status', '!=', 'cancelled')
                    ->count();
                if ($monthlyRiderOrders >= (int) $pkg->max_orders) {
                    return $this->errorResponse(
                        "This rider has reached their monthly order limit ({$pkg->max_orders} orders on the {$pkg->name} plan). Please assign another rider or upgrade their package.",
                        ['limit_reached' => true, 'max_orders' => (int) $pkg->max_orders],
                        422
                    );
                }
            }
        }

        $order->update(['rider_id' => $data['rider_id'] ?? null]);

        if ($order->rider_id) {
            $rider = User::find($order->rider_id);
            OrderStatusLog::create([
                'order_id' => $order->id,
                'status' => $order->status,
                'changed_by' => $request->user()->id,
                'note' => 'Driver assigned: ' . ($rider?->name ?? 'Rider #' . $order->rider_id),
            ]);

            if ($rider) {
                $order->loadMissing('restaurant:id,name');
                $restName = $order->restaurant?->name ?? 'Restaurant';
                $amount = number_format((float) $order->total_amount, 0);
                ExpoPushService::sendToUser(
                    $rider,
                    "New Delivery Assigned: {$order->order_number}",
                    "Pickup from {$restName} • Total Rs. {$amount}",
                    [
                        'type' => 'order_assigned',
                        'order_id' => $order->id,
                        'order_number' => $order->order_number,
                    ]
                );
            }
        }

        return $this->show($request, $order);
    }

    public function addItem(Request $request, Order $order): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'orders')) {
            return $denied;
        }

        $data = $request->validate([
            'menu_item_id' => 'nullable|integer|exists:menu_items,id',
            'item_name' => 'required_without:menu_item_id|string|max:160',
            'unit_price' => 'required_without:menu_item_id|numeric|min:0',
            'quantity' => 'required|integer|min:1|max:50',
        ]);

        if (! empty($data['menu_item_id'])) {
            $mi = MenuItem::findOrFail($data['menu_item_id']);
            $name = $mi->name;
            $unit = (float) ($mi->discount_price ?? $mi->price);
            $menuItemId = $mi->id;
        } else {
            $name = $data['item_name'];
            $unit = (float) $data['unit_price'];
            $menuItemId = null;
        }

        $qty = (int) $data['quantity'];
        OrderItem::create([
            'order_id' => $order->id,
            'menu_item_id' => $menuItemId,
            'item_name' => $name,
            'unit_price' => $unit,
            'quantity' => $qty,
            'total_price' => $unit * $qty,
        ]);

        $this->recalculateTotals($order);

        return $this->show($request, $order);
    }

    public function removeItem(Request $request, Order $order, OrderItem $item): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'orders')) {
            return $denied;
        }

        if ((int) $item->order_id !== (int) $order->id) {
            return $this->errorResponse('Item does not belong to this order.', null, 403);
        }

        $item->delete();
        $this->recalculateTotals($order);

        return $this->show($request, $order);
    }

    public function updateNotes(Request $request, Order $order): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'orders')) {
            return $denied;
        }

        $data = $request->validate([
            'customer_notes' => 'nullable|string|max:1000',
            'invoice_notes' => 'nullable|string|max:1000',
            'pickup_time' => 'nullable|date',
        ]);

        $order->update($data);

        return $this->show($request, $order);
    }

    private function recalculateTotals(Order $order): void
    {
        $subtotal = (float) $order->items()->sum('total_price');
        $total = max(0, $subtotal + (float) $order->delivery_fee + (float) $order->tax_amount - (float) $order->discount_amount);
        $order->update([
            'subtotal' => $subtotal,
            'total_amount' => $total,
        ]);
    }

    private function formatLiveOrder(Order $o): array
    {
        $placedAt = $o->placed_at ?? $o->created_at;
        $deliveredAt = $o->delivered_at;
        $totalMinutes = ($placedAt && $deliveredAt)
            ? max(1, (int) $placedAt->diffInMinutes($deliveredAt))
            : null;

        $customerOrdersCount = $o->customer_id
            ? Order::where('customer_id', $o->customer_id)->count()
            : 0;

        return [
            'id' => $o->id,
            'order_number' => $o->order_number,
            'status' => $o->status,
            'status_label' => Order::STATUS_LABELS[$o->status] ?? $o->status,
            'driver_status' => $o->driver_status,
            'driver_status_label' => $o->driver_status
                ? (Order::DRIVER_STATUS_LABELS[$o->driver_status] ?? ucfirst(str_replace('_', ' ', $o->driver_status)))
                : null,
            'placed_at' => $placedAt?->toIso8601String(),
            'pickup_time' => $o->pickup_time?->toIso8601String(),
            'delivered_at' => $deliveredAt?->toIso8601String(),
            'total_minutes' => $totalMinutes,
            'estimated_prep_minutes' => $o->estimated_prep_minutes,
            'delivery_mode' => $o->delivery_mode ?? 'bitebox_delivery',
            'subtotal' => (float) $o->subtotal,
            'delivery_fee' => (float) $o->delivery_fee,
            'discount_amount' => (float) $o->discount_amount,
            'total_amount' => (float) $o->total_amount,
            'payment_method' => $o->payment_method,
            'payment_status' => $o->payment_status,
            'customer_notes' => $o->customer_notes,
            'invoice_number' => $o->invoice_number,
            'invoice_notes' => $o->invoice_notes,
            'invoice_sent_at' => $o->invoice_sent_at?->toIso8601String(),
            'delivery_address' => $o->delivery_address,
            'delivery_area' => $o->delivery_area,
            'delivery_latitude' => $o->delivery_latitude ? (float) $o->delivery_latitude : null,
            'delivery_longitude' => $o->delivery_longitude ? (float) $o->delivery_longitude : null,
            'customer' => [
                'id' => $o->customer_id,
                'name' => $o->delivery_recipient_name ?? $o->customer?->name ?? 'Customer',
                'phone' => $o->delivery_phone ?? $o->customer?->phone,
                'email' => $o->customer?->email,
                'phone_verified' => (bool) $o->customer?->phone_verified_at,
                'email_verified' => (bool) $o->customer?->email_verified_at,
                'client_score' => (float) ($o->customer?->client_score ?? 5.0),
                'total_orders' => $customerOrdersCount,
            ],
            'driver' => $o->rider ? [
                'id' => $o->rider->id,
                'name' => $o->rider->name,
                'phone' => $o->rider->phone,
                'is_online' => (bool) $o->rider->is_online,
            ] : null,
            'restaurant' => $o->restaurant ? [
                'id' => $o->restaurant->id,
                'name' => $o->restaurant->name,
                'slug' => $o->restaurant->slug,
                'phone' => $o->restaurant->phone,
                'email' => $o->restaurant->email,
                'closes_at' => $o->restaurant->primaryBranch?->closes_at,
                'area' => $o->restaurant->primaryBranch?->area,
            ] : null,
            'bitebox_contact' => [
                'name' => config('bitebox.name', 'BiteBox'),
                'tagline' => config('bitebox.tagline', '0% Commission Food Delivery'),
                'phone' => config('bitebox.phone', '+92 300 0000000'),
                'email' => config('bitebox.email', 'support@bitebox.pk'),
                'website' => config('bitebox.website', 'bitebox.pk'),
                'address' => config('bitebox.address', 'Sukkur, Pakistan'),
                'footer_note' => config('bitebox.footer_note', 'Thank you for ordering!'),
            ],
            'items' => $o->items->map(fn ($i) => [
                'id' => $i->id,
                'item_name' => $i->item_name,
                'quantity' => (int) $i->quantity,
                'unit_price' => (float) $i->unit_price,
                'total_price' => (float) $i->total_price,
                'selected_options' => $i->selected_options ?? [],
                'special_instructions' => $i->special_instructions ?? null,
            ])->values(),
            'status_logs' => $o->relationLoaded('statusLogs')
                ? $o->statusLogs->map(fn ($log) => [
                    'status' => $log->status,
                    'note' => $log->note,
                    'created_at' => $log->created_at?->toIso8601String(),
                ])->values()
                : [],
        ];
    }
}
