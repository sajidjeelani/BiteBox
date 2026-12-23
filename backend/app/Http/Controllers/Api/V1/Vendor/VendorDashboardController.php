<?php

namespace App\Http\Controllers\Api\V1\Vendor;

use App\Models\Order;
use App\Models\Restaurant;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VendorDashboardController extends BaseVendorController
{
    public function index(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $ordersQuery = Order::where('restaurant_id', $restaurant->id);

        $now = Carbon::now();
        $todayStart = $now->copy()->startOfDay();
        $weekStart = $now->copy()->subDays(6)->startOfDay();
        $monthStart = $now->copy()->startOfMonth();

        // KPI counts
        $allOrdersCount = (clone $ordersQuery)->count();
        $currentOrdersCount = (clone $ordersQuery)->whereIn('status', Order::ACTIVE_STATUSES)->count();
        $deliveredCount = (clone $ordersQuery)->where('status', 'delivered')->count();
        $cancelledCount = (clone $ordersQuery)->where('status', 'cancelled')->count();

        $todayOrdersCount = (clone $ordersQuery)->where('created_at', '>=', $todayStart)->count();
        $weekOrdersCount = (clone $ordersQuery)->where('created_at', '>=', $weekStart)->count();
        $monthOrdersCount = (clone $ordersQuery)->where('created_at', '>=', $monthStart)->count();

        // Earnings (sum of subtotal + own_delivery or total_amount excluding cancelled)
        $earningsBase = (clone $ordersQuery)->whereNotIn('status', ['cancelled']);
        $totalEarnings = (float) (clone $earningsBase)->sum('total_amount');
        $todayEarnings = (float) (clone $earningsBase)->where('created_at', '>=', $todayStart)->sum('total_amount');
        $weekEarnings = (float) (clone $earningsBase)->where('created_at', '>=', $weekStart)->sum('total_amount');
        $monthEarnings = (float) (clone $earningsBase)->where('created_at', '>=', $monthStart)->sum('total_amount');
        $avgOrderValue = $allOrdersCount > $cancelledCount
            ? round($totalEarnings / max(1, $allOrdersCount - $cancelledCount), 2)
            : 0.0;

        // Fetch last 180 days once for fast PHP aggregation (works identically on MySQL & SQLite)
        $recentOrders = Order::where('restaurant_id', $restaurant->id)
            ->where('created_at', '>=', $now->copy()->subMonths(6)->startOfMonth())
            ->get(['id', 'status', 'total_amount', 'created_at', 'placed_at']);

        // Daily series (last 14 days)
        $daily = [];
        for ($i = 13; $i >= 0; $i--) {
            $day = $now->copy()->subDays($i)->startOfDay();
            $dayEnd = $day->copy()->endOfDay();
            $bucket = $recentOrders->filter(fn ($o) => ($o->placed_at ?? $o->created_at)->between($day, $dayEnd));
            $daily[] = [
                'label' => $day->format('M j'),
                'orders' => $bucket->count(),
                'earnings' => round((float) $bucket->where('status', '!=', 'cancelled')->sum('total_amount'), 2),
            ];
        }

        // Weekly series (last 8 weeks)
        $weekly = [];
        for ($w = 7; $w >= 0; $w--) {
            $start = $now->copy()->subWeeks($w)->startOfWeek();
            $end = $start->copy()->endOfWeek();
            $bucket = $recentOrders->filter(fn ($o) => ($o->placed_at ?? $o->created_at)->between($start, $end));
            $weekly[] = [
                'label' => $start->format('M j'),
                'orders' => $bucket->count(),
                'earnings' => round((float) $bucket->where('status', '!=', 'cancelled')->sum('total_amount'), 2),
            ];
        }

        // Monthly series (last 6 months)
        $monthly = [];
        for ($m = 5; $m >= 0; $m--) {
            $start = $now->copy()->subMonths($m)->startOfMonth();
            $end = $start->copy()->endOfMonth();
            $bucket = $recentOrders->filter(fn ($o) => ($o->placed_at ?? $o->created_at)->between($start, $end));
            $monthly[] = [
                'label' => $start->format('M Y'),
                'orders' => $bucket->count(),
                'earnings' => round((float) $bucket->where('status', '!=', 'cancelled')->sum('total_amount'), 2),
            ];
        }

        // Status breakdown (shared canonical order statuses)
        $statusCounts = (clone $ordersQuery)
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status')
            ->toArray();

        $statusBreakdown = array_map(fn ($status) => [
            'status' => $status,
            'label' => Order::STATUS_LABELS[$status] ?? ucfirst($status),
            'count' => (int) ($statusCounts[$status] ?? 0),
        ], Order::STATUSES);

        // Latest 6 orders preview
        $latestOrders = Order::with('items')
            ->where('restaurant_id', $restaurant->id)
            ->latest('placed_at')
            ->limit(6)
            ->get()
            ->map(fn ($o) => [
                'id' => $o->id,
                'order_number' => $o->order_number,
                'customer_name' => $o->delivery_recipient_name,
                'area' => $o->delivery_area,
                'items_count' => $o->items->sum('quantity'),
                'total_amount' => (float) $o->total_amount,
                'status' => $o->status,
                'status_label' => Order::STATUS_LABELS[$o->status] ?? $o->status,
                'placed_at' => ($o->placed_at ?? $o->created_at)->toIso8601String(),
            ]);

        return $this->successResponse([
            'restaurant' => [
                'id' => $restaurant->id,
                'name' => $restaurant->name,
                'slug' => $restaurant->slug,
                'is_open' => (bool) $restaurant->is_open,
                'delivery_mode' => $restaurant->delivery_mode,
                'logo_url' => $restaurant->logo_url,
            ],
            'kpis' => [
                'all_orders' => $allOrdersCount,
                'current_orders' => $currentOrdersCount,
                'delivered_orders' => $deliveredCount,
                'cancelled_orders' => $cancelledCount,
                'today_orders' => $todayOrdersCount,
                'week_orders' => $weekOrdersCount,
                'month_orders' => $monthOrdersCount,
                'total_earnings' => round($totalEarnings, 2),
                'today_earnings' => round($todayEarnings, 2),
                'week_earnings' => round($weekEarnings, 2),
                'month_earnings' => round($monthEarnings, 2),
                'avg_order_value' => $avgOrderValue,
                'menu_items_count' => $restaurant->menuItems()->count(),
                'pending_ads_count' => $restaurant->ads()->where('status', 'pending')->count(),
            ],
            'charts' => [
                'daily' => $daily,
                'weekly' => $weekly,
                'monthly' => $monthly,
            ],
            'status_breakdown' => $statusBreakdown,
            'latest_orders' => $latestOrders,
        ], 'Vendor dashboard retrieved successfully.');
    }
}
