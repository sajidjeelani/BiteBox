<?php

namespace App\Http\Controllers\Api\V1\Vendor;

use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\MenuItemOption;
use App\Models\MenuItemOptionGroup;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class VendorMenuController extends BaseVendorController
{
    public function index(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $categories = MenuCategory::where('restaurant_id', $restaurant->id)
            ->orderBy('sort_order')
            ->get(['id', 'name', 'slug', 'description', 'is_active', 'sort_order']);

        $items = MenuItem::with(['category:id,name', 'optionGroups.options'])
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('sort_order')
            ->latest('id')
            ->get()
            ->map(fn ($item) => $this->formatItem($item));

        return $this->successResponse([
            'categories' => $categories,
            'items' => $items,
        ], 'Menu retrieved successfully.');
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $data = $request->validate([
            'name' => 'required|string|max:120',
            'description' => 'nullable|string|max:255',
        ]);

        $category = MenuCategory::create([
            'restaurant_id' => $restaurant->id,
            'name' => $data['name'],
            'slug' => Str::slug($data['name']) . '-' . Str::random(4),
            'description' => $data['description'] ?? null,
            'is_active' => true,
            'sort_order' => MenuCategory::where('restaurant_id', $restaurant->id)->max('sort_order') + 1,
        ]);

        return $this->successResponse($category, 'Category added.', 201);
    }

    public function destroyCategory(Request $request, MenuCategory $category): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $category->restaurant_id !== (int) $restaurant->id) {
            return $this->errorResponse('Category does not belong to your restaurant.', null, 403);
        }

        $category->delete();

        return $this->successResponse(null, 'Category removed.');
    }

    public function storeItem(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        // Enforce active package & max_menu_items cap for vendors
        if (! $request->user()->isAdmin()) {
            if (! $restaurant->hasActiveSubscription()) {
                return $this->errorResponse(
                    'Your subscription has expired or is suspended. Please renew your package to add new menu items.',
                    ['subscription_expired' => true],
                    422
                );
            }
            $pkg = $restaurant->package;
            if ($pkg && $pkg->max_menu_items !== null) {
                $currentCount = MenuItem::where('restaurant_id', $restaurant->id)->count();
                if ($currentCount >= (int) $pkg->max_menu_items) {
                    return $this->errorResponse(
                        "Your {$pkg->name} plan allows up to {$pkg->max_menu_items} menu items. Please upgrade your subscription package to add more.",
                        ['limit_reached' => true, 'max_menu_items' => (int) $pkg->max_menu_items],
                        422
                    );
                }
            }
        }

        $data = $this->validateItem($request);

        $item = DB::transaction(function () use ($restaurant, $data) {
            $item = MenuItem::create([
                'restaurant_id' => $restaurant->id,
                'menu_category_id' => $data['menu_category_id'],
                'name' => $data['name'],
                'slug' => Str::slug($data['name']) . '-' . Str::random(4),
                'description' => $data['description'] ?? null,
                'price' => $data['price'],
                'discount_price' => $data['discount_price'] ?? null,
                'image_url' => $data['image_url'] ?? null,
                'is_available' => $data['is_available'] ?? true,
                'is_blocked' => $data['is_blocked'] ?? false,
                'is_featured' => $data['is_featured'] ?? false,
                'is_vegetarian' => $data['is_vegetarian'] ?? false,
                'sort_order' => MenuItem::where('restaurant_id', $restaurant->id)->max('sort_order') + 1,
            ]);

            $this->syncOptionGroups($item, $data['option_groups'] ?? []);

            return $item->load(['category:id,name', 'optionGroups.options']);
        });

        return $this->successResponse($this->formatItem($item), 'Food item added successfully.', 201);
    }

    public function updateItem(Request $request, MenuItem $item): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $item->restaurant_id !== (int) $restaurant->id) {
            return $this->errorResponse('Food item does not belong to your restaurant.', null, 403);
        }

        $data = $this->validateItem($request);

        DB::transaction(function () use ($item, $data) {
            $item->update([
                'menu_category_id' => $data['menu_category_id'],
                'name' => $data['name'],
                'description' => $data['description'] ?? null,
                'price' => $data['price'],
                'discount_price' => $data['discount_price'] ?? null,
                'image_url' => $data['image_url'] ?? $item->image_url,
                'is_available' => $data['is_available'] ?? $item->is_available,
                'is_blocked' => $data['is_blocked'] ?? $item->is_blocked,
                'is_featured' => $data['is_featured'] ?? $item->is_featured,
                'is_vegetarian' => $data['is_vegetarian'] ?? $item->is_vegetarian,
            ]);

            if (array_key_exists('option_groups', $data)) {
                $this->syncOptionGroups($item, $data['option_groups'] ?? []);
            }
        });

        $item->load(['category:id,name', 'optionGroups.options']);

        return $this->successResponse($this->formatItem($item), 'Food item updated successfully.');
    }

    public function toggleItem(Request $request, MenuItem $item): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $item->restaurant_id !== (int) $restaurant->id) {
            return $this->errorResponse('Food item does not belong to your restaurant.', null, 403);
        }

        $field = $request->input('field', 'is_available');
        if (! in_array($field, ['is_available', 'is_blocked', 'is_featured'], true)) {
            return $this->errorResponse('Invalid toggle field.', null, 422);
        }

        $item->update([$field => ! $item->{$field}]);

        $label = match ($field) {
            'is_blocked' => $item->is_blocked ? 'Item blocked from customer menu.' : 'Item unblocked and restored.',
            'is_featured' => $item->is_featured ? 'Item marked as featured.' : 'Item removed from featured.',
            default => $item->is_available ? 'Item marked available.' : 'Item marked sold out.',
        };

        return $this->successResponse(
            $this->formatItem($item->load(['category:id,name', 'optionGroups.options'])),
            $label
        );
    }

    public function destroyItem(Request $request, MenuItem $item): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        if ((int) $item->restaurant_id !== (int) $restaurant->id) {
            return $this->errorResponse('Food item does not belong to your restaurant.', null, 403);
        }

        $item->delete();

        return $this->successResponse(null, 'Food item deleted successfully.');
    }

    public function bulkDiscount(Request $request): JsonResponse
    {
        $restaurant = $this->denyUnlessVendorOrAdmin($request);
        if ($restaurant instanceof JsonResponse) {
            return $restaurant;
        }

        $data = $request->validate([
            'apply_to' => 'required|in:all,selected',
            'item_ids' => 'nullable|required_if:apply_to,selected|array',
            'item_ids.*' => 'integer',
            'discount_type' => 'nullable|in:fixed,percentage',
            'discount_value' => 'nullable|numeric|min:0',
            'discount_starts_at' => 'nullable|date',
            'discount_expires_at' => 'nullable|date|after_or_equal:discount_starts_at',
            'discount_active' => 'required|boolean',
        ]);

        $query = MenuItem::where('restaurant_id', $restaurant->id);
        if ($data['apply_to'] === 'selected') {
            $query->whereIn('id', $data['item_ids'] ?? []);
        }

        $count = $query->update([
            'discount_type' => $data['discount_active'] ? ($data['discount_type'] ?? null) : null,
            'discount_value' => $data['discount_active'] ? ($data['discount_value'] ?? 0) : null,
            'discount_starts_at' => $data['discount_active'] ? ($data['discount_starts_at'] ?? null) : null,
            'discount_expires_at' => $data['discount_active'] ? ($data['discount_expires_at'] ?? null) : null,
            'discount_active' => $data['discount_active'],
        ]);

        return $this->successResponse(
            ['updated_count' => $count],
            $data['discount_active']
                ? "Discount applied to {$count} food item(s) and is now live!"
                : "Discount removed from {$count} food item(s)."
        );
    }

    private function validateItem(Request $request): array
    {
        return $request->validate([
            'menu_category_id' => 'required|integer|exists:menu_categories,id',
            'name' => 'required|string|max:160',
            'description' => 'nullable|string|max:1000',
            'price' => 'required|numeric|min:0',
            'discount_price' => 'nullable|numeric|min:0',
            'discount_type' => 'nullable|in:fixed,percentage',
            'discount_value' => 'nullable|numeric|min:0',
            'discount_starts_at' => 'nullable|date',
            'discount_expires_at' => 'nullable|date|after_or_equal:discount_starts_at',
            'discount_active' => 'boolean',
            'image_url' => 'nullable|string|max:500',
            'is_available' => 'boolean',
            'is_blocked' => 'boolean',
            'is_featured' => 'boolean',
            'is_vegetarian' => 'boolean',
            'option_groups' => 'nullable|array',
            'option_groups.*.name' => 'required|string|max:120',
            'option_groups.*.selection_type' => 'nullable|in:single,multiple',
            'option_groups.*.is_required' => 'boolean',
            'option_groups.*.min_select' => 'nullable|integer|min:0',
            'option_groups.*.max_select' => 'nullable|integer|min:1',
            'option_groups.*.options' => 'nullable|array',
            'option_groups.*.options.*.name' => 'required|string|max:120',
            'option_groups.*.options.*.price_delta' => 'nullable|numeric|min:0',
            'option_groups.*.options.*.is_popular' => 'boolean',
            'option_groups.*.options.*.is_available' => 'boolean',
        ]);
    }

    private function syncOptionGroups(MenuItem $item, array $groups): void
    {
        $item->optionGroups()->each(function (MenuItemOptionGroup $g) {
            $g->options()->delete();
            $g->delete();
        });

        foreach ($groups as $gIndex => $groupData) {
            $group = MenuItemOptionGroup::create([
                'menu_item_id' => $item->id,
                'name' => $groupData['name'],
                'selection_type' => $groupData['selection_type'] ?? 'single',
                'is_required' => (bool) ($groupData['is_required'] ?? false),
                'min_select' => (int) ($groupData['min_select'] ?? (($groupData['is_required'] ?? false) ? 1 : 0)),
                'max_select' => (int) ($groupData['max_select'] ?? (($groupData['selection_type'] ?? 'single') === 'single' ? 1 : 5)),
                'sort_order' => $gIndex,
            ]);

            foreach ($groupData['options'] ?? [] as $oIndex => $optData) {
                MenuItemOption::create([
                    'option_group_id' => $group->id,
                    'name' => $optData['name'],
                    'price_delta' => (float) ($optData['price_delta'] ?? 0),
                    'is_popular' => (bool) ($optData['is_popular'] ?? false),
                    'is_available' => (bool) ($optData['is_available'] ?? true),
                    'sort_order' => $oIndex,
                ]);
            }
        }
    }

    private function formatItem(MenuItem $item): array
    {
        $pricing = app(\App\Services\PromotionService::class)->computeItemPrice($item);

        return [
            'id' => $item->id,
            'menu_category_id' => $item->menu_category_id,
            'category_name' => $item->category?->name,
            'name' => $item->name,
            'slug' => $item->slug,
            'description' => $item->description,
            'price' => (float) $item->price,
            'discount_price' => $item->discount_price !== null ? (float) $item->discount_price : null,
            'discount_type' => $item->discount_type,
            'discount_value' => $item->discount_value !== null ? (float) $item->discount_value : null,
            'discount_starts_at' => $item->discount_starts_at?->toIso8601String(),
            'discount_expires_at' => $item->discount_expires_at?->toIso8601String(),
            'discount_active' => (bool) $item->discount_active,
            'effective_price' => $pricing['effective_price'],
            'discount_percent' => $pricing['discount_percent'],
            'has_discount' => $pricing['has_discount'],
            'image_url' => $item->image_url,
            'is_available' => (bool) $item->is_available,
            'is_blocked' => (bool) $item->is_blocked,
            'is_featured' => (bool) $item->is_featured,
            'is_vegetarian' => (bool) $item->is_vegetarian,
            'option_groups' => $item->optionGroups->map(fn ($g) => [
                'id' => $g->id,
                'name' => $g->name,
                'selection_type' => $g->selection_type,
                'is_required' => (bool) $g->is_required,
                'min_select' => (int) $g->min_select,
                'max_select' => (int) $g->max_select,
                'options' => $g->options->map(fn ($o) => [
                    'id' => $o->id,
                    'name' => $o->name,
                    'price_delta' => (float) $o->price_delta,
                    'is_popular' => (bool) $o->is_popular,
                    'is_available' => (bool) $o->is_available,
                ])->values(),
            ])->values(),
        ];
    }
}
