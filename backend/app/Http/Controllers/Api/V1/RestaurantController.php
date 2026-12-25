<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\RestaurantResource;
use App\Models\MenuItem;
use App\Models\Restaurant;
use App\Services\RestaurantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RestaurantController extends BaseApiController
{
    public function __construct(
        protected RestaurantService $restaurantService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['city_id', 'city_slug', 'search', 'category', 'is_open', 'featured']);
        $restaurants = $this->restaurantService->listRestaurants($filters);

        return $this->successResponse(
            RestaurantResource::collection($restaurants),
            'Restaurants retrieved successfully.'
        );
    }

    public function show(string $identifier): JsonResponse
    {
        $restaurant = $this->restaurantService->getRestaurantWithMenu($identifier);

        return $this->successResponse(
            new RestaurantResource($restaurant),
            'Restaurant details retrieved successfully.'
        );
    }

    public function categories(Request $request): JsonResponse
    {
        $cityId = $request->query('city_id') ? (int) $request->query('city_id') : null;
        $categories = $this->restaurantService->listAvailableCategories($cityId);

        return $this->successResponse(
            $categories,
            'Menu categories retrieved successfully.'
        );
    }

    /**
     * Global food & restaurant search for autocomplete and /search results page.
     */
    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        $cityId = $request->query('city_id') ? (int) $request->query('city_id') : null;
        $limit = min(max((int) $request->query('limit', 40), 1), 100);

        if ($q === '') {
            return $this->successResponse([
                'items' => [],
                'restaurants' => [],
            ], 'Empty search query.');
        }

        $itemsQuery = MenuItem::with([
            'restaurant.primaryBranch',
            'restaurant.city',
            'category:id,name',
            'optionGroups.options' => fn ($oq) => $oq->where('is_available', true)->orderBy('sort_order'),
        ])
            ->where('is_available', true)
            ->where(function ($sub) {
                $sub->where('is_blocked', false)->orWhereNull('is_blocked');
            })
            ->whereHas('restaurant', function ($rq) use ($cityId) {
                $rq->where('is_active', true);
                if ($cityId) {
                    $rq->where('city_id', $cityId);
                }
            })
            ->where(function ($sub) use ($q) {
                $sub->where('name', 'like', "%{$q}%")
                    ->orWhere('description', 'like', "%{$q}%")
                    ->orWhereHas('category', fn ($cq) => $cq->where('name', 'like', "%{$q}%"));
            })
            ->orderByRaw('CASE WHEN LOWER(name) LIKE ? THEN 0 WHEN LOWER(name) LIKE ? THEN 1 ELSE 2 END', [
                strtolower($q) . '%',
                '%' . strtolower($q) . '%',
            ])
            ->orderBy('name')
            ->orderByRaw('COALESCE(discount_price, price) ASC')
            ->limit($limit)
            ->get();

        $items = $itemsQuery->map(function (MenuItem $item) {
            $rest = $item->restaurant;
            return [
                'id' => $item->id,
                'name' => $item->name,
                'slug' => $item->slug,
                'description' => $item->description,
                'price' => (float) $item->price,
                'discount_price' => $item->discount_price !== null ? (float) $item->discount_price : null,
                'effective_price' => (float) ($item->discount_price ?? $item->price),
                'image_url' => $item->image_url,
                'is_available' => (bool) $item->is_available,
                'is_featured' => (bool) $item->is_featured,
                'category_name' => $item->category?->name,
                'option_groups' => $item->optionGroups->map(fn ($g) => [
                    'id' => $g->id,
                    'name' => $g->name,
                    'selection_type' => $g->selection_type,
                    'is_required' => (bool) $g->is_required,
                    'min_selections' => (int) ($g->min_selections ?? 0),
                    'max_selections' => $g->max_selections !== null ? (int) $g->max_selections : null,
                    'options' => $g->options->map(fn ($o) => [
                        'id' => $o->id,
                        'name' => $o->name,
                        'price_delta' => (float) ($o->price_delta ?? 0),
                        'is_default' => (bool) ($o->is_default ?? false),
                        'is_available' => (bool) ($o->is_available ?? true),
                    ])->values(),
                ])->values(),
                'restaurant' => $rest ? [
                    'id' => $rest->id,
                    'name' => $rest->name,
                    'slug' => $rest->slug,
                    'logo_url' => $rest->logo_url,
                    'banner_url' => $rest->banner_url,
                    'rating' => (float) ($rest->rating ?? 4.5),
                    'delivery_fee' => (float) ($rest->delivery_fee ?? 0),
                    'estimated_delivery_minutes' => (int) ($rest->estimated_delivery_minutes ?? 30),
                    'is_open' => (bool) $rest->is_open,
                    'primary_branch' => $rest->primaryBranch ? [
                        'id' => $rest->primaryBranch->id,
                        'area' => $rest->primaryBranch->area,
                        'address' => $rest->primaryBranch->address,
                    ] : null,
                ] : null,
            ];
        })->values();

        $matchingRestaurantIds = $itemsQuery->pluck('restaurant_id')->unique()->filter()->values();

        $restaurants = Restaurant::with(['primaryBranch', 'city'])
            ->where('is_active', true)
            ->when($cityId, fn ($rq) => $rq->where('city_id', $cityId))
            ->where(function ($sub) use ($q, $matchingRestaurantIds) {
                $sub->where('name', 'like', "%{$q}%")
                    ->orWhere('cuisine_type', 'like', "%{$q}%")
                    ->orWhere('description', 'like', "%{$q}%");
                if ($matchingRestaurantIds->isNotEmpty()) {
                    $sub->orWhereIn('id', $matchingRestaurantIds);
                }
            })
            ->limit(24)
            ->get();

        return $this->successResponse([
            'items' => $items,
            'restaurants' => RestaurantResource::collection($restaurants),
        ], 'Search results retrieved successfully.');
    }

    /**
     * Public: Get direct payment (bank / wallet / QR) details ONLY when admin has enabled them.
     * Returns restaurant details (if enabled) and online/active riders in the same city (if enabled).
     */
    public function directPaymentOptions(string $identifier): JsonResponse
    {
        $restaurant = Restaurant::where(function ($q) use ($identifier) {
            if (ctype_digit($identifier)) {
                $q->where('id', (int) $identifier);
            } else {
                $q->where('slug', $identifier);
            }
        })->where('is_active', true)->firstOrFail();

        $filterPublicPayment = function (?array $settings): ?array {
            if (! $settings) {
                return null;
            }
            $easypaisa = ! empty($settings['easypaisa_enabled']);
            $jazzcash = ! empty($settings['jazzcash_enabled']);
            $bank = ! empty($settings['bank_enabled']);
            if (! $easypaisa && ! $jazzcash && ! $bank) {
                return null;
            }

            return [
                'easypaisa_enabled' => $easypaisa,
                'easypaisa_account_title' => $easypaisa ? ($settings['easypaisa_account_title'] ?? '') : '',
                'easypaisa_number' => $easypaisa ? ($settings['easypaisa_number'] ?? '') : '',
                'easypaisa_qr_url' => $easypaisa ? ($settings['easypaisa_qr_url'] ?? null) : null,
                'jazzcash_enabled' => $jazzcash,
                'jazzcash_account_title' => $jazzcash ? ($settings['jazzcash_account_title'] ?? '') : '',
                'jazzcash_number' => $jazzcash ? ($settings['jazzcash_number'] ?? '') : '',
                'jazzcash_qr_url' => $jazzcash ? ($settings['jazzcash_qr_url'] ?? null) : null,
                'bank_enabled' => $bank,
                'bank_name' => $bank ? ($settings['bank_name'] ?? '') : '',
                'bank_account_title' => $bank ? ($settings['bank_account_title'] ?? '') : '',
                'bank_iban' => $bank ? ($settings['bank_iban'] ?? '') : '',
                'bank_qr_url' => $bank ? ($settings['bank_qr_url'] ?? null) : null,
                'payment_instructions' => $settings['payment_instructions'] ?? '',
            ];
        };

        $restaurantDetails = $restaurant->allow_direct_payment
            ? $filterPublicPayment($restaurant->payment_settings)
            : null;

        $drivers = \App\Models\DriverProfile::with('user:id,name,city_id,is_online,is_active')
            ->where('allow_direct_payment', true)
            ->whereHas('user', function ($uq) use ($restaurant) {
                $uq->where('role', 'rider')
                    ->where('is_active', true)
                    ->where('is_online', true);
                if ($restaurant->city_id) {
                    $uq->where(function ($cq) use ($restaurant) {
                        $cq->where('city_id', $restaurant->city_id)
                            ->orWhereNull('city_id');
                    });
                }
            })
            ->get()
            ->map(function ($profile) use ($filterPublicPayment) {
                $details = $filterPublicPayment($profile->payment_settings);
                if (! $details) {
                    return null;
                }
                return [
                    'id' => $profile->user_id,
                    'name' => $profile->full_name ?: ($profile->user?->name ?? 'Rider'),
                    'vehicle_type' => $profile->vehicle_type ?? 'bike',
                    'details' => $details,
                ];
            })
            ->filter()
            ->values();

        return $this->successResponse([
            'restaurant' => [
                'id' => $restaurant->id,
                'name' => $restaurant->name,
                'allow_direct_payment' => (bool) $restaurant->allow_direct_payment,
                'details' => $restaurantDetails,
            ],
            'drivers' => $drivers,
        ], 'Direct payment options retrieved.');
    }
}
