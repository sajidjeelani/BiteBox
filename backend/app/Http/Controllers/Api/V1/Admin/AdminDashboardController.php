<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\Order;
use App\Models\Restaurant;
use App\Models\RestaurantAd;
use App\Models\SystemSetting;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDashboardController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'dashboard')) {
            return $denied;
        }

        $now = Carbon::now();
        $todayStart = $now->copy()->startOfDay();
        $monthStart = $now->copy()->startOfMonth();

        $totalRestaurants = Restaurant::count();
        $activeRestaurants = Restaurant::where('is_active', true)->count();
        $openRestaurants = Restaurant::where('is_open', true)->count();
        $subscribedRestaurants = Restaurant::whereNotNull('subscription_plan')
            ->where('subscription_plan', '!=', 'free')
            ->where('subscription_status', 'active')
            ->count();

        $totalDrivers = User::where('role', 'rider')->count();
        $onlineDrivers = User::where('role', 'rider')->where('is_online', true)->count();
        $totalCustomers = User::where('role', 'customer')->count();
        $pendingAds = RestaurantAd::where('status', 'pending')->count();

        $totalOrders = Order::count();
        $todayOrders = Order::where('placed_at', '>=', $todayStart)->count();
        $todayCancelled = Order::where('placed_at', '>=', $todayStart)->where('status', 'cancelled')->count();
        $monthOrders = Order::where('placed_at', '>=', $monthStart)->count();
        $activeOrders = Order::whereIn('status', Order::ACTIVE_STATUSES)->count();

        $totalRevenue = (float) Order::where('status', '!=', 'cancelled')->sum('total_amount');
        $monthRevenue = (float) Order::where('status', '!=', 'cancelled')->where('placed_at', '>=', $monthStart)->sum('total_amount');
        $todayRevenue = (float) Order::where('status', '!=', 'cancelled')->where('placed_at', '>=', $todayStart)->sum('total_amount');

        $recentOrders = Order::where('placed_at', '>=', $now->copy()->subMonths(6)->startOfMonth())
            ->get(['id', 'status', 'total_amount', 'placed_at', 'created_at']);

        // Monthly Revenue & Orders (last 6 months)
        $monthly = [];
        for ($m = 5; $m >= 0; $m--) {
            $start = $now->copy()->subMonths($m)->startOfMonth();
            $end = $start->copy()->endOfMonth();
            $bucket = $recentOrders->filter(fn ($o) => ($o->placed_at ?? $o->created_at)->between($start, $end));
            $monthly[] = [
                'label' => $start->format('M Y'),
                'orders' => $bucket->count(),
                'revenue' => round((float) $bucket->where('status', '!=', 'cancelled')->sum('total_amount'), 2),
            ];
        }

        // Daily Orders (last 14 days)
        $daily = [];
        for ($d = 13; $d >= 0; $d--) {
            $start = $now->copy()->subDays($d)->startOfDay();
            $end = $start->copy()->endOfDay();
            $bucket = $recentOrders->filter(fn ($o) => ($o->placed_at ?? $o->created_at)->between($start, $end));
            $daily[] = [
                'label' => $start->format('M j'),
                'orders' => $bucket->count(),
                'revenue' => round((float) $bucket->where('status', '!=', 'cancelled')->sum('total_amount'), 2),
            ];
        }

        // Subscription breakdown chart
        $subPlans = Restaurant::selectRaw("COALESCE(subscription_plan, 'free') as plan, COUNT(*) as count")
            ->groupBy('plan')
            ->pluck('count', 'plan')
            ->toArray();

        // Top Restaurants table
        $topRestaurants = Restaurant::withCount('orders')
            ->with('city:id,name')
            ->orderByDesc('orders_count')
            ->limit(8)
            ->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'name' => $r->name,
                'slug' => $r->slug,
                'city' => $r->city?->name,
                'cuisine_type' => $r->cuisine_type,
                'subscription_plan' => $r->subscription_plan ?? 'free',
                'subscription_status' => $r->subscription_status ?? 'active',
                'is_open' => (bool) $r->is_open,
                'is_active' => (bool) $r->is_active,
                'orders_count' => (int) $r->orders_count,
                'revenue' => round((float) Order::where('restaurant_id', $r->id)->where('status', '!=', 'cancelled')->sum('total_amount'), 2),
            ]);

        return $this->successResponse([
            'store_status' => SystemSetting::ordersStatus(),
            'kpis' => [
                'total_restaurants' => $totalRestaurants,
                'active_restaurants' => $activeRestaurants,
                'open_restaurants' => $openRestaurants,
                'subscribed_restaurants' => $subscribedRestaurants,
                'total_drivers' => $totalDrivers,
                'online_drivers' => $onlineDrivers,
                'total_customers' => $totalCustomers,
                'pending_ads' => $pendingAds,
                'total_orders' => $totalOrders,
                'today_orders' => $todayOrders,
                'today_cancelled' => $todayCancelled,
                'month_orders' => $monthOrders,
                'active_orders' => $activeOrders,
                'total_revenue' => round($totalRevenue, 2),
                'month_revenue' => round($monthRevenue, 2),
                'today_revenue' => round($todayRevenue, 2),
            ],
            'charts' => [
                'monthly' => $monthly,
                'daily' => $daily,
                'subscriptions' => [
                    ['plan' => 'Free', 'count' => (int) ($subPlans['free'] ?? 0)],
                    ['plan' => 'Starter', 'count' => (int) ($subPlans['starter'] ?? 0)],
                    ['plan' => 'Pro', 'count' => (int) ($subPlans['pro'] ?? 0)],
                ],
                'drivers' => [
                    ['label' => 'Online', 'count' => $onlineDrivers],
                    ['label' => 'Offline', 'count' => max(0, $totalDrivers - $onlineDrivers)],
                ],
            ],
            'top_restaurants' => $topRestaurants,
        ], 'Admin dashboard retrieved.');
    }
}
