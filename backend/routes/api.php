<?php

use App\Http\Controllers\Api\V1\AddressController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CityController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\RestaurantController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Health check
    Route::get('/health', fn () => response()->json([
        'success' => true,
        'message' => 'BiteBox API v1 is running.',
        'data' => ['version' => '1.0.0'],
        'errors' => null,
    ]));

    // Public City & Location endpoints
    Route::get('/cities', [CityController::class, 'index']);
    Route::get('/cities/detect', [CityController::class, 'detect']);

    // Public Restaurant Discovery & Menu endpoints
    Route::get('/categories', [RestaurantController::class, 'categories']);
    Route::get('/restaurants', [RestaurantController::class, 'index']);
    Route::get('/restaurants/{identifier}', [RestaurantController::class, 'show']);

    // Public Authentication endpoints
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);

    // Protected Customer endpoints (Laravel Sanctum)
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

        // Orders (Placement, Tracking, History)
        Route::get('/orders', [OrderController::class, 'index']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::get('/orders/{identifier}', [OrderController::class, 'show']);

        // Payments & COD History
        Route::get('/payments', [PaymentController::class, 'index']);
    });
});
