<?php

namespace App\Http\Controllers\Api\V1\Vendor;

use App\Models\Order;
use App\Models\OrderStatusLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class VendorOrderController extends BaseVendorController
{
    public function index(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $query = Order::with(['items', 'customer:id,name,email,phone', 'statusLogs', 'restaurant.primaryBranch'])
            ->where('restaurant_id', $restaurant->id)
            ->whereIn('status', Order::VENDOR_VISIBLE_STATUSES)
            ->latest('placed_at');

        $status = $request->query('status');
        if ($status === 'active') {
            $query->whereIn('status', Order::VENDOR_ACTIVE_STATUSES);
        } elseif ($status && in_array($status, Order::VENDOR_VISIBLE_STATUSES, true)) {
            $query->where('status', $status);
        }

        if ($request->boolean('today')) {
            $query->where('placed_at', '>=', now()->startOfDay());
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('delivery_recipient_name', 'like', "%{$search}%")
                    ->orWhere('delivery_phone', 'like', "%{$search}%")
                    ->orWhere('delivery_area', 'like', "%{$search}%");
            });
        }

        $orders = $query->limit(100)->get()->map(fn ($o) => $this->formatOrder($o));

        return $this->successResponse([
            'orders' => $orders,
            'statuses' => array_map(fn ($s) => [
                'value' => $s,
                'label' => Order::VENDOR_STATUS_LABELS[$s] ?? ucfirst($s),
            ], Order::VENDOR_VISIBLE_STATUSES),
        ], 'Orders retrieved successfully.');
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $order->restaurant_id !== (int) $restaurant->id && ! $request->user()->isAdmin()) {
            return $this->errorResponse('Order does not belong to your restaurant.', null, 403);
        }

        $order->load(['items', 'customer:id,name,email,phone', 'statusLogs', 'restaurant']);

        return $this->successResponse($this->formatOrder($order), 'Order retrieved.');
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $order->restaurant_id !== (int) $restaurant->id && ! $request->user()->isAdmin()) {
            return $this->errorResponse('Order does not belong to your restaurant.', null, 403);
        }

        $data = $request->validate([
            'status' => ['required', Rule::in(Order::STATUSES)],
            'estimated_prep_minutes' => 'nullable|integer|min:5|max:180',
            'note' => 'nullable|string|max:255',
            'cancellation_reason' => 'nullable|string|max:255',
        ]);

        // M2: Block modifying terminal orders and disallow invalid backward jumps
        if (in_array($order->status, ['delivered', 'cancelled'], true) && $data['status'] !== $order->status) {
            return $this->errorResponse("Cannot change status of an order that is already {$order->status}.", null, 422);
        }

        $orderRank = [
            'pending' => 1,
            'confirmed' => 2,
            'preparing' => 3,
            'ready_for_pickup' => 4,
            'out_for_delivery' => 5,
            'delivered' => 6,
        ];
        if (
            $data['status'] !== 'cancelled' &&
            isset($orderRank[$order->status], $orderRank[$data['status']]) &&
            $orderRank[$data['status']] < $orderRank[$order->status]
        ) {
            return $this->errorResponse(
                "Cannot move order backward from {$order->status} to {$data['status']}.",
                null,
                422
            );
        }

        $updates = ['status' => $data['status']];

        if (array_key_exists('estimated_prep_minutes', $data) && $data['estimated_prep_minutes'] !== null) {
            $updates['estimated_prep_minutes'] = (int) $data['estimated_prep_minutes'];
        }

        if ($data['status'] === 'delivered' && ! $order->delivered_at) {
            $updates['delivered_at'] = now();
            if ($order->payment_status === 'pending') {
                $updates['payment_status'] = 'collected';
            }
        }

        if ($data['status'] === 'cancelled') {
            $updates['cancelled_at'] = now();
            $updates['cancellation_reason'] = $data['cancellation_reason'] ?? 'Cancelled by restaurant.';
            app(\App\Services\PromotionService::class)->releaseCouponUsage($order);
        }

        $order->update($updates);

        OrderStatusLog::create([
            'order_id' => $order->id,
            'status' => $data['status'],
            'changed_by' => $request->user()->id,
            'note' => $data['note']
                ?? ($request->user()->isAdmin() ? 'Updated by Super Admin' : 'Updated by restaurant owner'),
        ]);

        $order->load(['items', 'customer:id,name,email,phone', 'statusLogs']);

        \App\Services\OrderEmailService::notifyOrderEvent($order, $data['status']);
        if ($data['status'] === 'delivered') {
            app(\App\Services\ReferralService::class)->handleOrderDelivered($order);
        }

        return $this->successResponse($this->formatOrder($order), 'Order status updated.');
    }

    public function createInvoice(Request $request, Order $order): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $order->restaurant_id !== (int) $restaurant->id && ! $request->user()->isAdmin()) {
            return $this->errorResponse('Order does not belong to your restaurant.', null, 403);
        }

        $data = $request->validate([
            'invoice_notes' => 'nullable|string|max:500',
        ]);

        $order->update([
            'invoice_number' => $order->invoice_number ?: 'INV-' . $order->order_number,
            'invoice_notes' => $data['invoice_notes'] ?? $order->invoice_notes,
            'invoiced_at' => $order->invoiced_at ?: now(),
        ]);

        $order->load(['items', 'customer:id,name,email,phone', 'statusLogs']);

        return $this->successResponse($this->formatOrder($order), 'Invoice created successfully.');
    }

    public function sendInvoice(Request $request, Order $order): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $order->restaurant_id !== (int) $restaurant->id && ! $request->user()->isAdmin()) {
            return $this->errorResponse('Order does not belong to your restaurant.', null, 403);
        }

        if (! $order->invoice_number) {
            $order->invoice_number = 'INV-' . $order->order_number;
            $order->invoiced_at = now();
        }

        $order->invoice_sent_at = now();
        $order->save();

        $order->load(['items', 'customer:id,name,email,phone', 'statusLogs']);

        return $this->successResponse(
            $this->formatOrder($order),
            'Invoice marked as sent to ' . ($order->customer?->email ?? $order->delivery_phone) . '.'
        );
    }

    public function invoiceHtml(Request $request, Order $order): Response|JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $order->restaurant_id !== (int) $restaurant->id && ! $request->user()->isAdmin()) {
            return $this->errorResponse('Order does not belong to your restaurant.', null, 403);
        }

        $order->load(['items', 'customer', 'restaurant.primaryBranch']);

        $invoiceNo = $order->invoice_number ?: 'INV-' . $order->order_number;
        $r = $order->restaurant;
        $branch = $r?->primaryBranch;

        $rows = '';
        foreach ($order->items as $item) {
            $opts = '';
            if (is_array($item->selected_options) && count($item->selected_options) > 0) {
                $names = array_map(fn ($o) => e($o['option_name'] ?? $o['name'] ?? ''), $item->selected_options);
                $opts = '<div style="font-size:11px;color:#64748b;">' . implode(', ', array_filter($names)) . '</div>';
            }
            $rows .= '<tr>'
                . '<td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;">' . e($item->item_name) . $opts . '</td>'
                . '<td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">' . (int) $item->quantity . '</td>'
                . '<td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:right;">Rs. ' . number_format((float) $item->unit_price, 0) . '</td>'
                . '<td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">Rs. ' . number_format((float) $item->total_price, 0) . '</td>'
                . '</tr>';
        }

        $html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice ' . e($invoiceNo) . '</title>'
            . '<style>body{font-family:Arial,sans-serif;color:#0f172a;margin:0;padding:32px;background:#f8fafc;}'
            . '.card{max-width:720px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;}'
            . '.btn{background:#f97316;color:#fff;border:none;padding:10px 18px;border-radius:10px;font-weight:700;cursor:pointer;}'
            . '@media print{.no-print{display:none;}body{background:#fff;padding:0;}.card{border:none;}}</style></head><body>'
            . '<div class="card">'
            . '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;">'
            . '<div><h1 style="margin:0;font-size:22px;color:#ea580c;">' . e($r?->name ?? 'BiteBox Restaurant') . '</h1>'
            . '<p style="margin:4px 0;font-size:12px;color:#64748b;">' . e($branch?->address ?? '') . '</p>'
            . '<p style="margin:0;font-size:12px;color:#64748b;">Phone: ' . e($r?->phone ?? '') . ($r?->email ? ' • ' . e($r->email) : '') . '</p></div>'
            . '<div style="text-align:right;"><div style="font-size:12px;color:#64748b;text-transform:uppercase;font-weight:700;">Tax Invoice / Receipt</div>'
            . '<div style="font-size:18px;font-weight:800;margin-top:4px;">' . e($invoiceNo) . '</div>'
            . '<div style="font-size:12px;color:#64748b;">Order: ' . e($order->order_number) . '</div>'
            . '<div style="font-size:12px;color:#64748b;">Date: ' . e(($order->placed_at ?? $order->created_at)->format('d M Y, h:i A')) . '</div></div></div>'
            . '<div style="display:flex;justify-content:space-between;background:#f8fafc;border-radius:12px;padding:14px 16px;margin-bottom:20px;font-size:13px;">'
            . '<div><div style="font-size:11px;color:#64748b;font-weight:700;">BILL TO</div>'
            . '<div style="font-weight:700;margin-top:2px;">' . e($order->delivery_recipient_name) . '</div>'
            . '<div>' . e($order->delivery_phone) . '</div>'
            . '<div style="color:#475569;">' . e($order->delivery_address) . '</div></div>'
            . '<div style="text-align:right;"><div style="font-size:11px;color:#64748b;font-weight:700;">STATUS</div>'
            . '<div style="font-weight:700;margin-top:2px;">' . e(Order::STATUS_LABELS[$order->status] ?? $order->status) . '</div>'
            . '<div style="font-size:12px;color:#475569;">Payment: ' . strtoupper(e($order->payment_method)) . ' (' . ucfirst(e($order->payment_status)) . ')</div>'
            . '</div></div>'
            . '<table style="width:100%;border-collapse:collapse;font-size:13px;"><thead><tr style="background:#f1f5f9;">'
            . '<th style="padding:10px 8px;text-align:left;">Item</th>'
            . '<th style="padding:10px 8px;text-align:center;">Qty</th>'
            . '<th style="padding:10px 8px;text-align:right;">Price</th>'
            . '<th style="padding:10px 8px;text-align:right;">Total</th></tr></thead><tbody>' . $rows . '</tbody></table>'
            . '<div style="margin-top:18px;margin-left:auto;width:260px;font-size:13px;">'
            . '<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Subtotal</span><span>Rs. ' . number_format((float) $order->subtotal, 0) . '</span></div>'
            . '<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Delivery Fee</span><span>Rs. ' . number_format((float) $order->delivery_fee, 0) . '</span></div>'
            . '<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Discount</span><span>- Rs. ' . number_format((float) $order->discount_amount, 0) . '</span></div>'
            . '<div style="display:flex;justify-content:space-between;padding:10px 0;margin-top:6px;border-top:2px solid #0f172a;font-size:16px;font-weight:800;"><span>Grand Total</span><span>Rs. ' . number_format((float) $order->total_amount, 0) . '</span></div></div>'
            . ($order->invoice_notes ? '<p style="margin-top:18px;font-size:12px;color:#475569;"><strong>Notes:</strong> ' . e($order->invoice_notes) . '</p>' : '')
            . '<div class="no-print" style="margin-top:24px;text-align:center;"><button class="btn" onclick="window.print()">Print / Save as PDF</button></div>'
            . '<p style="margin-top:24px;text-align:center;font-size:11px;color:#64748b;line-height:1.5;">'
            . '<strong>' . e(config('bitebox.name', 'BiteBox')) . '</strong> • ' . e(config('bitebox.tagline', '0% Commission Food Delivery')) . '<br>'
            . e(config('bitebox.phone', '+92 300 0000000')) . ' • ' . e(config('bitebox.email', 'support@bitebox.pk')) . ' • ' . e(config('bitebox.website', 'bitebox.pk')) . '<br>'
            . e(config('bitebox.address', 'Sukkur, Pakistan'))
            . '</p>'
            . '</div></body></html>';

        return response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8']);
    }

    private function formatOrder(Order $o): array
    {
        return [
            'id' => $o->id,
            'order_number' => $o->order_number,
            'status' => $o->status,
            'status_label' => Order::VENDOR_STATUS_LABELS[$o->status] ?? (Order::STATUS_LABELS[$o->status] ?? $o->status),
            'driver_status' => $o->driver_status,
            'driver_status_label' => $o->driver_status
                ? (Order::DRIVER_STATUS_LABELS[$o->driver_status] ?? ucfirst(str_replace('_', ' ', $o->driver_status)))
                : null,
            'estimated_prep_minutes' => $o->estimated_prep_minutes,
            'delivery_mode' => $o->delivery_mode ?? 'bitebox_delivery',
            'customer_name' => $o->delivery_recipient_name,
            'customer_email' => $o->customer?->email,
            'delivery_phone' => $o->delivery_phone,
            'delivery_address' => $o->delivery_address,
            'delivery_area' => $o->delivery_area,
            'customer_notes' => $o->customer_notes,
            'subtotal' => (float) $o->subtotal,
            'delivery_fee' => (float) $o->delivery_fee,
            'discount_amount' => (float) $o->discount_amount,
            'total_amount' => (float) $o->total_amount,
            'payment_method' => $o->payment_method,
            'payment_status' => $o->payment_status,
            'invoice_number' => $o->invoice_number,
            'invoice_notes' => $o->invoice_notes,
            'invoiced_at' => $o->invoiced_at?->toIso8601String(),
            'invoice_sent_at' => $o->invoice_sent_at?->toIso8601String(),
            'placed_at' => ($o->placed_at ?? $o->created_at)->toIso8601String(),
            'bitebox_contact' => [
                'name' => config('bitebox.name', 'BiteBox'),
                'tagline' => config('bitebox.tagline', '0% Commission Food Delivery'),
                'phone' => config('bitebox.phone', '+92 300 0000000'),
                'whatsapp' => config('bitebox.whatsapp', '+92 300 0000000'),
                'email' => config('bitebox.email', 'support@bitebox.pk'),
                'website' => config('bitebox.website', 'bitebox.pk'),
                'address' => config('bitebox.address', 'Sukkur, Pakistan'),
                'footer_note' => config('bitebox.footer_note', 'Thank you for ordering!'),
            ],
            'restaurant_info' => $o->relationLoaded('restaurant') && $o->restaurant ? [
                'name' => $o->restaurant->name,
                'phone' => $o->restaurant->phone,
                'email' => $o->restaurant->email,
                'address' => $o->restaurant->primaryBranch?->address,
                'area' => $o->restaurant->primaryBranch?->area,
            ] : null,
            'items' => $o->items->map(fn ($i) => [
                'id' => $i->id,
                'item_name' => $i->item_name,
                'quantity' => (int) $i->quantity,
                'unit_price' => (float) $i->unit_price,
                'total_price' => (float) $i->total_price,
                'selected_options' => $i->selected_options ?? [],
                'special_instructions' => $i->special_instructions ?? null,
                'unavailable_action' => $i->unavailable_action ?? null,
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
