<?php

namespace App\Services;

use App\Models\MenuCategory;
use App\Models\Restaurant;
use Illuminate\Database\Eloquent\Collection;

class RestaurantService
{
    public function listRestaurants(array $filters = []): Collection
    {
        $query = Restaurant::query()
            ->with(['city', 'primaryBranch'])
            ->where('is_active', true);

        if (! empty($filters['city_id'])) {
            $query->where('city_id', (int) $filters['city_id']);
        } elseif (! empty($filters['city_slug'])) {
            $query->whereHas('city', fn ($q) => $q->where('slug', $filters['city_slug']));
        }

        if (! empty($filters['search'])) {
            $search = trim($filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('cuisine_type', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhereHas('menuItems', fn ($itemQuery) => $itemQuery->where('name', 'like', "%{$search}%"));
            });
        }

        if (! empty($filters['category'])) {
            $category = trim($filters['category']);
            $query->where(function ($q) use ($category) {
                $q->where('cuisine_type', 'like', "%{$category}%")
                    ->orWhereHas('menuCategories', fn ($catQuery) => $catQuery
                        ->where('name', 'like', "%{$category}%")
                        ->orWhere('slug', strtolower($category)));
            });
        }

        if (isset($filters['is_open']) && $filters['is_open'] !== '') {
            $query->where('is_open', filter_var($filters['is_open'], FILTER_VALIDATE_BOOLEAN));
        }

        if (isset($filters['featured']) && filter_var($filters['featured'], FILTER_VALIDATE_BOOLEAN)) {
            $query->where('is_featured', true);
        }

        return $query
            ->orderByDesc('is_featured')
            ->orderByDesc('is_open')
            ->orderByDesc('rating')
            ->get();
    }

    public function getRestaurantWithMenu(string $identifier): Restaurant
    {
        $query = Restaurant::query()
            ->with([
                'city',
                'primaryBranch',
                'menuCategories' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order'),
                'menuCategories.items' => fn ($q) => $q->where('is_available', true)->where('is_blocked', false)->orderBy('sort_order'),
                'menuCategories.items.optionGroups' => fn ($q) => $q->orderBy('sort_order'),
                'menuCategories.items.optionGroups.options' => fn ($q) => $q->where('is_available', true)->orderBy('sort_order'),
                'approvedAds',
            ])
            ->where('is_active', true);

        if (is_numeric($identifier)) {
            return $query->where('id', (int) $identifier)->firstOrFail();
        }

        return $query->where('slug', $identifier)->firstOrFail();
    }

    public function listAvailableCategories(?int $cityId = null): array
    {
        $query = MenuCategory::query()
            ->where('is_active', true)
            ->whereHas('restaurant', function ($q) use ($cityId) {
                $q->where('is_active', true);
                if ($cityId) {
                    $q->where('city_id', $cityId);
                }
            });

        return $query
            ->select('name')
            ->distinct()
            ->orderBy('name')
            ->pluck('name')
            ->values()
            ->all();
    }
}
