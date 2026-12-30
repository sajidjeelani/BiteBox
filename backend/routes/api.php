<?php

use App\Http\Controllers\Api\V1\AddressController;
use App\Http\Controllers\Api\V1\Admin\AdminAdController;
use App\Http\Controllers\Api\V1\Admin\AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\AdminDriverController;
use App\Http\Controllers\Api\V1\Admin\AdminLiveOrderController;
use App\Http\Controllers\Api\V1\Admin\AdminManagementController;
use App\Http\Controllers\Api\V1\Admin\AdminBlockController;
use App\Http\Controllers\Api\V1\Admin\AdminCashCollectionController;
use App\Http\Controllers\Api\V1\Admin\AdminPackageController;
use App\Http\Controllers\Api\V1\Admin\AdminReportController;
use App\Http\Controllers\Api\V1\Admin\AdminRestaurantController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CityController;
use App\Http\Controllers\Api\V1\Driver\DriverPanelController;
use App\Http\Controllers\Api\V1\EmailPreferenceController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\OrderFeedbackController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\RestaurantController;
use App\Http\Controllers\Api\V1\SubscriptionController;
use App\Http\Controllers\Api\V1\Admin\AdminSubscriptionRequestController;
use App\Http\Controllers\Api\V1\Vendor\VendorAdController;
use App\Http\Controllers\Api\V1\Vendor\VendorDashboardController;
use App\Http\Controllers\Api\V1\Vendor\VendorMenuController;
use App\Http\Controllers\Api\V1\Vendor\VendorOrderController;
use App\Http\Controllers\Api\V1\Vendor\VendorRestaurantController;
use App\Models\Order;
use App\Models\SystemSetting;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Health check
    Route::get('/health', fn () => response()->json([
        'success' => true,
        'message' => 'BiteBox API v1 is running.',
        'data' => ['version' => '1.0.0'],
        'errors' => null,
    ]));

    // Public global open/close order status (for storefront alert banner)
    Route::get('/store-status', fn () => response()->json([
        'success' => true,
        'message' => 'Store status retrieved.',
        'data' => SystemSetting::ordersStatus(),
        'errors' => null,
    ]));

    // Public business settings (applied across Website, Admin, and Vendor portals)
    Route::get('/business-settings', fn () => response()->json([
        'success' => true,
        'message' => 'Business settings retrieved.',
        'data' => SystemSetting::businessSettings(),
        'errors' => null,
    ]));

    // Public rider / deliveryman join application (requires NIC, Licence, live camera photo)
    Route::post('/driver-requests', [AdminDriverController::class, 'submitJoinRequest'])->middleware('throttle:5,1');

    // Shared canonical order statuses (used by Customer, Vendor, Rider, and Super Admin portals)
    Route::get('/order-statuses', fn () => response()->json([
        'success' => true,
        'message' => 'Order statuses retrieved.',
        'data' => array_map(fn ($s) => [
            'value' => $s,
            'label' => Order::STATUS_LABELS[$s] ?? ucfirst($s),
            'is_active' => in_array($s, Order::ACTIVE_STATUSES, true),
        ], Order::STATUSES),
        'errors' => null,
    ]));

    // Public City & Location endpoints
    Route::get('/cities', [CityController::class, 'index']);
    Route::get('/cities/detect', [CityController::class, 'detect']);
    Route::get('/location/autocomplete', [CityController::class, 'autocomplete']);

    // Public Restaurant Discovery & Menu endpoints
    Route::get('/categories', [RestaurantController::class, 'categories']);
    Route::get('/search', [RestaurantController::class, 'search']);
    Route::get('/restaurants', [RestaurantController::class, 'index']);
    Route::get('/restaurants/{identifier}/direct-payment-options', [RestaurantController::class, 'directPaymentOptions']);
    Route::get('/restaurants/{identifier}/coupons', [\App\Http\Controllers\Api\V1\PromotionController::class, 'publicRestaurantCoupons']);
    Route::get('/restaurants/{identifier}', [RestaurantController::class, 'show']);

    // Public Packages & Subscription Requests (guest or logged-in)
    Route::get('/packages', [SubscriptionController::class, 'packages']);
    Route::post('/subscription-requests', [SubscriptionController::class, 'submitRequest'])->middleware('throttle:10,1');

    // Public Referral Program
    Route::get('/referrals/info', [\App\Http\Controllers\Api\V1\ReferralController::class, 'publicInfo']);
    Route::get('/referrals/resolve/{code}', [\App\Http\Controllers\Api\V1\ReferralController::class, 'resolveCode']);

    // Public Authentication endpoints (Customers only; restaurants registered via Super Admin only)
    Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    // Protected endpoints (Laravel Sanctum)
    Route::middleware('auth:sanctum')->group(function () {
        // Profile & Session
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::put('/profile', [AuthController::class, 'updateProfile']);

        // Saved Delivery Addresses
        Route::get('/addresses', [AddressController::class, 'index']);
        Route::post('/addresses', [AddressController::class, 'store']);
        Route::put('/addresses/{address}', [AddressController::class, 'update']);
        Route::delete('/addresses/{address}', [AddressController::class, 'destroy']);

        // Promotions Preview
        Route::post('/promotions/preview', [\App\Http\Controllers\Api\V1\PromotionController::class, 'preview']);

        // Orders (Placement, Tracking, History)
        Route::get('/orders', [OrderController::class, 'index']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::get('/orders/{order}/feedback', [OrderFeedbackController::class, 'show']);
        Route::post('/orders/{order}/feedback', [OrderFeedbackController::class, 'store']);
        Route::get('/orders/{identifier}', [OrderController::class, 'show']);

        // Universal Reports & Issue Submissions (Customer, Vendor, Rider)
        Route::get('/reports/categories', [ReportController::class, 'categories']);
        Route::get('/reports', [ReportController::class, 'index']);
        Route::post('/reports', [ReportController::class, 'store']);

        // Payments & COD History
        Route::get('/payments', [PaymentController::class, 'index']);

        // Referral Dashboard (Customer, Restaurant, Rider)
        Route::get('/referrals/dashboard', [\App\Http\Controllers\Api\V1\ReferralController::class, 'dashboard']);

        // My Subscription & Email Notification Preferences (all roles)
        Route::get('/my-subscription', [SubscriptionController::class, 'mySubscription']);
        Route::get('/email-preferences', [EmailPreferenceController::class, 'show']);
        Route::put('/email-preferences', [EmailPreferenceController::class, 'update']);

        // Vendor / Restaurant Portal endpoints (strictly vendor role only)
        Route::prefix('vendor')->middleware(\App\Http\Middleware\EnsureWebPortalAccess::class)->group(function () {
            Route::get('/dashboard', [VendorDashboardController::class, 'index']);
            Route::get('/restaurant', [VendorRestaurantController::class, 'show']);
            Route::put('/restaurant', [VendorRestaurantController::class, 'update']);
            Route::patch('/restaurant/status', [VendorRestaurantController::class, 'toggleStatus']);
            Route::put('/restaurant/hours', [VendorRestaurantController::class, 'updateHours']);
            Route::put('/restaurant/payments', [VendorRestaurantController::class, 'updatePayments']);
            Route::post('/upload', [VendorRestaurantController::class, 'uploadImage']);

            Route::get('/menu', [VendorMenuController::class, 'index']);
            Route::post('/categories', [VendorMenuController::class, 'storeCategory']);
            Route::delete('/categories/{category}', [VendorMenuController::class, 'destroyCategory']);
            Route::post('/items', [VendorMenuController::class, 'storeItem']);
            Route::post('/items/bulk-discount', [VendorMenuController::class, 'bulkDiscount']);
            Route::put('/items/{item}', [VendorMenuController::class, 'updateItem']);
            Route::patch('/items/{item}/toggle', [VendorMenuController::class, 'toggleItem']);
            Route::delete('/items/{item}', [VendorMenuController::class, 'destroyItem']);

            Route::get('/coupons', [\App\Http\Controllers\Api\V1\Vendor\VendorCouponController::class, 'index']);
            Route::post('/coupons', [\App\Http\Controllers\Api\V1\Vendor\VendorCouponController::class, 'store']);
            Route::put('/coupons/{coupon}', [\App\Http\Controllers\Api\V1\Vendor\VendorCouponController::class, 'update']);
            Route::patch('/coupons/{coupon}/toggle', [\App\Http\Controllers\Api\V1\Vendor\VendorCouponController::class, 'toggle']);
            Route::delete('/coupons/{coupon}', [\App\Http\Controllers\Api\V1\Vendor\VendorCouponController::class, 'destroy']);
            Route::get('/coupons/{coupon}/usages', [\App\Http\Controllers\Api\V1\Vendor\VendorCouponController::class, 'usages']);

            Route::get('/orders', [VendorOrderController::class, 'index']);
            Route::get('/orders/{order}', [VendorOrderController::class, 'show']);
            Route::patch('/orders/{order}/status', [VendorOrderController::class, 'updateStatus']);
            Route::post('/orders/{order}/invoice', [VendorOrderController::class, 'createInvoice']);
            Route::post('/orders/{order}/invoice/send', [VendorOrderController::class, 'sendInvoice']);
            Route::get('/orders/{order}/invoice/html', [VendorOrderController::class, 'invoiceHtml']);

            Route::get('/ads', [VendorAdController::class, 'index']);
            Route::post('/ads', [VendorAdController::class, 'store']);
            Route::put('/ads/{ad}', [VendorAdController::class, 'update']);
            Route::patch('/ads/{ad}/toggle', [VendorAdController::class, 'toggle']);
            Route::delete('/ads/{ad}', [VendorAdController::class, 'destroy']);
        });

        // Super Admin Portal endpoints (requires role: admin + granular permissions)
        Route::prefix('admin')->group(function () {
            Route::get('/dashboard', [AdminDashboardController::class, 'index']);

            // Live Orders & Full Order Detail + Edit Items/Driver/Notes
            Route::get('/live-orders', [AdminLiveOrderController::class, 'index']);
            Route::get('/orders/{order}', [AdminLiveOrderController::class, 'show']);
            Route::patch('/orders/{order}/status', [AdminLiveOrderController::class, 'updateStatus']);
            Route::patch('/orders/{order}/assign-driver', [AdminLiveOrderController::class, 'assignDriver']);
            Route::post('/orders/{order}/items', [AdminLiveOrderController::class, 'addItem']);
            Route::delete('/orders/{order}/items/{item}', [AdminLiveOrderController::class, 'removeItem']);
            Route::patch('/orders/{order}/notes', [AdminLiveOrderController::class, 'updateNotes']);

            // Restaurants Registration & Subscriptions (Super Admin Only)
            Route::get('/restaurants', [AdminRestaurantController::class, 'index']);
            Route::post('/restaurants', [AdminRestaurantController::class, 'store']);
            Route::patch('/restaurants/{restaurant}', [AdminRestaurantController::class, 'update']);

            // Dynamic Packages (Admin Only — Restaurants & Deliveryman)
            Route::get('/packages', [AdminPackageController::class, 'index']);
            Route::post('/packages', [AdminPackageController::class, 'store']);
            Route::put('/packages/{package}', [AdminPackageController::class, 'update']);
            Route::delete('/packages/{package}', [AdminPackageController::class, 'destroy']);
            Route::post('/packages/{package}/assign-restaurant/{restaurant}', [AdminPackageController::class, 'assignToRestaurant']);
            Route::post('/packages/{package}/assign-driver/{user}', [AdminPackageController::class, 'assignToDriver']);

            // Subscription Requests Review & Approval
            Route::get('/subscription-requests', [AdminSubscriptionRequestController::class, 'index']);
            Route::patch('/subscription-requests/{subscriptionRequest}', [AdminSubscriptionRequestController::class, 'review']);

            Route::get('/cash-collections', [AdminCashCollectionController::class, 'index']);
            Route::post('/cash-collections', [AdminCashCollectionController::class, 'store']);

            // Advertisements Approval Workflow
            Route::get('/ads', [AdminAdController::class, 'index']);
            Route::patch('/ads/{ad}/review', [AdminAdController::class, 'review']);

            // Coupons & Free Delivery Offers
            Route::get('/coupons', [\App\Http\Controllers\Api\V1\Admin\AdminCouponController::class, 'index']);
            Route::post('/coupons', [\App\Http\Controllers\Api\V1\Admin\AdminCouponController::class, 'store']);
            Route::put('/coupons/{coupon}', [\App\Http\Controllers\Api\V1\Admin\AdminCouponController::class, 'update']);
            Route::patch('/coupons/{coupon}/toggle', [\App\Http\Controllers\Api\V1\Admin\AdminCouponController::class, 'toggle']);
            Route::delete('/coupons/{coupon}', [\App\Http\Controllers\Api\V1\Admin\AdminCouponController::class, 'destroy']);
            Route::get('/coupons/{coupon}/usages', [\App\Http\Controllers\Api\V1\Admin\AdminCouponController::class, 'usages']);

            Route::get('/free-delivery-offers', [\App\Http\Controllers\Api\V1\Admin\AdminFreeDeliveryController::class, 'index']);
            Route::post('/free-delivery-offers', [\App\Http\Controllers\Api\V1\Admin\AdminFreeDeliveryController::class, 'store']);
            Route::put('/free-delivery-offers/{offer}', [\App\Http\Controllers\Api\V1\Admin\AdminFreeDeliveryController::class, 'update']);
            Route::patch('/free-delivery-offers/{offer}/toggle', [\App\Http\Controllers\Api\V1\Admin\AdminFreeDeliveryController::class, 'toggle']);
            Route::delete('/free-delivery-offers/{offer}', [\App\Http\Controllers\Api\V1\Admin\AdminFreeDeliveryController::class, 'destroy']);

            // Referral Program Management (Super Admin)
            Route::get('/referrals', [\App\Http\Controllers\Api\V1\Admin\AdminReferralController::class, 'index']);
            Route::put('/referrals/settings', [\App\Http\Controllers\Api\V1\Admin\AdminReferralController::class, 'updateSettings']);
            Route::patch('/referrals/{referral}/review', [\App\Http\Controllers\Api\V1\Admin\AdminReferralController::class, 'review']);

            // Global Settings (Business Setup + Open/Close Orders + Branding Upload + Cities)
            Route::get('/cities', [\App\Http\Controllers\Api\V1\Admin\AdminCityController::class, 'index']);
            Route::post('/cities', [\App\Http\Controllers\Api\V1\Admin\AdminCityController::class, 'store']);
            Route::put('/cities/{city}', [\App\Http\Controllers\Api\V1\Admin\AdminCityController::class, 'update']);
            Route::delete('/cities/{city}', [\App\Http\Controllers\Api\V1\Admin\AdminCityController::class, 'destroy']);
            Route::get('/settings', [AdminManagementController::class, 'getSettings']);
            Route::put('/settings/business', [AdminManagementController::class, 'updateBusinessSettings']);
            Route::post('/settings/upload', [AdminManagementController::class, 'uploadBranding']);
            Route::put('/settings/orders-status', [AdminManagementController::class, 'updateOrdersStatus']);

            // Admins & Permissions Management (strict account isolation)
            Route::get('/admins', [AdminManagementController::class, 'listAdmins']);
            Route::post('/admins', [AdminManagementController::class, 'storeAdmin']);
            Route::patch('/admins/{user}', [AdminManagementController::class, 'updateAdmin']);

            // Deliveryman (Join Requests, Add New, List, Detail, Reviews)
            Route::get('/driver-requests', [AdminDriverController::class, 'listRequests']);
            Route::patch('/driver-requests/{joinRequest}/review', [AdminDriverController::class, 'reviewRequest']);
            Route::get('/driver-change-requests', [AdminDriverController::class, 'listChangeRequests']);
            Route::patch('/driver-change-requests/{changeRequest}/review', [AdminDriverController::class, 'reviewChangeRequest']);
            Route::get('/drivers', [AdminDriverController::class, 'index']);
            Route::get('/drivers/{user}', [AdminDriverController::class, 'show']);
            Route::post('/drivers', [AdminDriverController::class, 'store']);
            Route::patch('/drivers/{user}/toggle-online', [AdminDriverController::class, 'toggleOnline']);
            Route::patch('/drivers/{user}/payment-settings', [AdminDriverController::class, 'updatePaymentSettings']);
            Route::post('/drivers/{user}/payment-qr', [AdminDriverController::class, 'uploadPaymentQr']);
            Route::get('/driver-reviews', [AdminDriverController::class, 'reviews']);

            // Customers
            Route::get('/customers', [AdminManagementController::class, 'listCustomers']);

            // Reports & Complaints Review
            Route::get('/reports', [AdminReportController::class, 'index']);
            Route::patch('/reports/{report}', [AdminReportController::class, 'update']);

            // Super Admin Block / Unblock (Users, Riders, Restaurants)
            Route::patch('/users/{user}/block', [AdminBlockController::class, 'toggleUserBlock']);
            Route::patch('/restaurants/{restaurant}/block', [AdminBlockController::class, 'toggleRestaurantBlock']);
        });

        // Driver / Rider Panel endpoints (strictly role: rider, own assigned orders only)
        Route::prefix('driver')->middleware(\App\Http\Middleware\EnsureWebPortalAccess::class)->group(function () {
            Route::get('/dashboard', [DriverPanelController::class, 'dashboard']);
            Route::patch('/toggle-online', [DriverPanelController::class, 'toggleOnline']);
            Route::get('/orders', [DriverPanelController::class, 'orders']);
            Route::get('/orders/{order}', [DriverPanelController::class, 'showOrder']);
            Route::patch('/orders/{order}/status', [DriverPanelController::class, 'updateOrderStatus']);
            Route::get('/profile', [DriverPanelController::class, 'profile']);
            Route::put('/profile', [DriverPanelController::class, 'updateProfile']);
            Route::get('/payments', [DriverPanelController::class, 'payments']);
            Route::put('/payments', [DriverPanelController::class, 'updatePayments']);
            Route::post('/payments/qr', [DriverPanelController::class, 'uploadPaymentQr']);
            Route::post('/change-requests', [DriverPanelController::class, 'submitChangeRequest']);
            Route::get('/reviews', [DriverPanelController::class, 'reviews']);
            Route::post('/push-token', [DriverPanelController::class, 'updatePushToken']);
            Route::post('/location', [DriverPanelController::class, 'updateLocation']);
        });
    });
});
