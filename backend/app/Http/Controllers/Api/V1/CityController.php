<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\CityResource;
use App\Services\CityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class CityController extends BaseApiController
{
    // Wider bounding box covering Sukkur, Rohri, Township, Airport Road, and SITE Area
    private const SUKKUR_VIEWBOX = '68.74,27.80,68.96,27.60';
    private const SUKKUR_LAT = 27.7052;
    private const SUKKUR_LNG = 68.8574;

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

        if ($lat !== null && $lng !== null && is_numeric($lat) && is_numeric($lng)) {
            $check = $this->cityService->inspectCoordinates((float) $lat, (float) $lng);
            if (! $check['available'] || ! $check['city']) {
                return response()->json([
                    'success' => false,
                    'message' => 'Our services is not available in your city yet.',
                    'data' => [
                        'service_available' => false,
                        'city' => null,
                        'nearest_city' => $check['nearest_city'] ? new CityResource($check['nearest_city']) : null,
                        'distance_km' => $check['distance_km'],
                    ],
                    'errors' => null,
                ], 200);
            }

            return $this->successResponse(
                new CityResource($check['city']),
                'Active city resolved successfully.'
            );
        }

        $city = $this->cityService->getDefaultCity();

        if (! $city) {
            return $this->errorResponse('Our services is not available in your city yet.', [
                'service_available' => false,
            ], 404);
        }

        return $this->successResponse(
            new CityResource($city),
            'Active city resolved successfully.'
        );
    }

    /**
     * Sukkur-bounded location & POI autocomplete (hospitals, schools, shops, roads, areas).
     * Supports Google Places API when GOOGLE_MAPS_API_KEY + GOOGLE_PLACES_API_URL are set;
     * otherwise falls back to the free Nominatim endpoint configured in GEOCODING_API_URL.
     */
    public function autocomplete(Request $request): JsonResponse
    {
        $query = trim((string) $request->query('q', ''));
        if (mb_strlen($query) < 2) {
            return $this->successResponse([], 'Enter at least 2 characters to search.');
        }

        $googleKey = env('GOOGLE_MAPS_API_KEY');
        $googleEndpoint = env('GOOGLE_PLACES_API_URL');
        $provider = ($googleKey && $googleEndpoint) ? 'google' : 'osm';

        $cacheKey = 'sukkur_geo_v2_' . $provider . '_' . md5(strtolower($query));
        $cached = Cache::get($cacheKey);
        if (is_array($cached) && count($cached) > 0) {
            return $this->successResponse($cached, 'Sukkur area suggestions retrieved.');
        }

        if ($provider === 'google') {
            $results = $this->searchGooglePlaces($query, $googleEndpoint, $googleKey);
            if (empty($results)) {
                $results = $this->searchNominatim($query);
            }
        } else {
            $results = $this->searchNominatim($query);
        }

        // Only cache non-empty results so transient errors or missing env never stick for 12h
        if (count($results) > 0) {
            Cache::put($cacheKey, $results, now()->addHours(12));
        }

        return $this->successResponse($results, 'Sukkur area suggestions retrieved.');
    }

    private function searchGooglePlaces(string $query, string $endpoint, string $apiKey): array
    {
        try {
            $response = Http::timeout(6)
                ->withHeaders([
                    'X-Goog-Api-Key' => $apiKey,
                    'X-Goog-FieldMask' => 'suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.types',
                ])
                ->post($endpoint, [
                    'input' => $query,
                    'includedRegionCodes' => ['PK'],
                    'locationRestriction' => [
                        'circle' => [
                            'center' => [
                                'latitude' => self::SUKKUR_LAT,
                                'longitude' => self::SUKKUR_LNG,
                            ],
                            'radius' => 14000.0,
                        ],
                    ],
                ]);

            if (! $response->ok()) {
                Log::warning('Google Places autocomplete error', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);
                return [];
            }

            $suggestions = $response->json('suggestions') ?? [];
            $mapped = [];

            foreach ($suggestions as $item) {
                $pred = $item['placePrediction'] ?? null;
                if (! $pred) {
                    continue;
                }

                $structured = $pred['structuredFormat'] ?? [];
                $shortName = trim((string) ($structured['mainText']['text'] ?? $pred['text']['text'] ?? ''));
                $subtitle = trim((string) ($structured['secondaryText']['text'] ?? 'Sukkur'));

                if ($shortName === '') {
                    continue;
                }

                $types = $pred['types'] ?? [];
                $category = $this->classifyGoogleTypes($types);

                $mapped[] = [
                    'place_id' => (string) ($pred['placeId'] ?? md5($shortName . $subtitle)),
                    'short_name' => $shortName,
                    'label' => $shortName . ', Sukkur',
                    'subtitle' => $subtitle,
                    'category' => $category,
                    'latitude' => null,
                    'longitude' => null,
                ];
            }

            return array_values($mapped);
        } catch (\Throwable $e) {
            Log::warning('Google Places autocomplete exception', [
                'message' => $e->getMessage(),
            ]);
            return [];
        }
    }

    private function searchNominatim(string $query): array
    {
        $endpoint = env('GEOCODING_API_URL');
        if (! $endpoint) {
            return [];
        }

        $raw = $this->queryNominatim($endpoint, $query);

        // Retry with "Sukkur" appended if bounded raw query returned nothing
        if (empty($raw)) {
            $raw = $this->queryNominatim($endpoint, $query . ' Sukkur');
        }

        $mapped = [];
        $seen = [];

        foreach ($raw as $place) {
            $display = (string) ($place['display_name'] ?? '');
            $lowerDisplay = strtolower($display);

            // Allow Sukkur and adjacent Rohri results within the bounding box
            if (! str_contains($lowerDisplay, 'sukkur') && ! str_contains($lowerDisplay, 'rohri')) {
                continue;
            }

            $addr = $place['address'] ?? [];
            $class = strtolower((string) ($place['class'] ?? ''));
            $type = strtolower((string) ($place['type'] ?? ''));

            // Prioritize actual POI name (hospital, school, shop, landmark) over road/area name
            $primary = trim((string) (
                ($place['name'] ?? '') !== ''
                    ? $place['name']
                    : ($addr['amenity']
                        ?? $addr['shop']
                        ?? $addr['healthcare']
                        ?? $addr['building']
                        ?? $addr['office']
                        ?? $addr['tourism']
                        ?? $addr['neighbourhood']
                        ?? $addr['suburb']
                        ?? $addr['road']
                        ?? explode(',', $display)[0])
            ));

            if ($primary === '') {
                continue;
            }

            $dedupeKey = strtolower($primary . '|' . ($addr['road'] ?? ''));
            if (isset($seen[$dedupeKey])) {
                continue;
            }
            $seen[$dedupeKey] = true;

            $category = $this->classifyOsmPlace($class, $type, $addr);
            $areaCity = str_contains($lowerDisplay, 'rohri') ? 'Rohri, Sukkur' : 'Sukkur';

            $subtitleParts = array_filter([
                $addr['road'] ?? null,
                $addr['suburb'] ?? $addr['neighbourhood'] ?? null,
                $areaCity,
            ], fn ($v) => $v && strtolower($v) !== strtolower($primary));

            $mapped[] = [
                'place_id' => (string) ($place['place_id'] ?? md5($display)),
                'short_name' => $primary,
                'label' => $primary . ', Sukkur',
                'subtitle' => implode(', ', array_unique($subtitleParts)),
                'category' => $category,
                'latitude' => isset($place['lat']) ? (float) $place['lat'] : null,
                'longitude' => isset($place['lon']) ? (float) $place['lon'] : null,
            ];
        }

        return array_values($mapped);
    }

    private function queryNominatim(string $endpoint, string $query): array
    {
        try {
            $response = Http::timeout(6)
                ->withHeaders([
                    'User-Agent' => 'BiteBox-Sukkur/1.0 (local food delivery app)',
                    'Accept-Language' => 'en',
                ])
                ->get($endpoint, [
                    'q' => $query,
                    'format' => 'json',
                    'addressdetails' => 1,
                    'countrycodes' => 'pk',
                    'viewbox' => self::SUKKUR_VIEWBOX,
                    'bounded' => 1,
                    'limit' => 10,
                ]);

            if (! $response->ok()) {
                Log::warning('Nominatim autocomplete error', [
                    'status' => $response->status(),
                    'body' => mb_substr($response->body(), 0, 300),
                ]);
                return [];
            }

            return $response->json() ?? [];
        } catch (\Throwable $e) {
            Log::warning('Nominatim autocomplete exception', [
                'message' => $e->getMessage(),
            ]);
            return [];
        }
    }

    private function classifyOsmPlace(string $class, string $type, array $addr): string
    {
        $combined = strtolower($class . ' ' . $type . ' ' . implode(' ', array_keys($addr)));

        if (preg_match('/hospital|clinic|doctors|pharmacy|healthcare|medical/', $combined)) {
            return 'hospital';
        }
        if (preg_match('/school|college|university|academy|institute|kindergarten|education/', $combined)) {
            return 'school';
        }
        if (preg_match('/shop|supermarket|mall|market|bakery|mart|store|convenience|grocery/', $combined)) {
            return 'shop';
        }
        if (preg_match('/restaurant|cafe|fast_food|food_court/', $combined)) {
            return 'food';
        }

        return 'area';
    }

    private function classifyGoogleTypes(array $types): string
    {
        $joined = strtolower(implode(' ', $types));

        if (preg_match('/hospital|doctor|health|pharmacy|clinic/', $joined)) {
            return 'hospital';
        }
        if (preg_match('/school|university|college|education/', $joined)) {
            return 'school';
        }
        if (preg_match('/store|shop|supermarket|mall|grocery|market/', $joined)) {
            return 'shop';
        }
        if (preg_match('/restaurant|cafe|food|bakery/', $joined)) {
            return 'food';
        }

        return 'area';
    }
}
