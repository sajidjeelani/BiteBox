<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\CityResource;
use App\Services\CityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CityController extends BaseApiController
{
    public function __construct(
        protected CityService $cityService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $activeOnly = $request->boolean('active_only', false);
        $cities = $this->cityService->listCities($activeOnly);

        return $this->successResponse(
            CityResource::collection($cities),
            'Cities retrieved successfully.'
        );
    }

    public function detect(Request $request): JsonResponse
    {
        $lat = $request->query('latitude');
        $lng = $request->query('longitude');

        $city = ($lat !== null && $lng !== null && is_numeric($lat) && is_numeric($lng))
            ? $this->cityService->resolveCityByCoordinates((float) $lat, (float) $lng)
            : $this->cityService->getDefaultCity();

        if (! $city) {
            return $this->errorResponse('No active city is available right now.', null, 404);
        }

        return $this->successResponse(
            new CityResource($city),
            'Active city resolved successfully.'
        );
    }
}
