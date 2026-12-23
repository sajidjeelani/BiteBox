<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\RestaurantResource;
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
}
