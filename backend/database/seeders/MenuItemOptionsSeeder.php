<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MenuItemOptionsSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();
        $items = DB::table('menu_items')->get();

        foreach ($items as $item) {
            // Skip if options already exist for this item (idempotent)
            $exists = DB::table('menu_item_option_groups')
                ->where('menu_item_id', $item->id)
                ->exists();
            if ($exists) {
                continue;
            }

            $name = strtolower($item->name);

            if (str_contains($name, 'pizza')) {
                $this->seedGroup($item->id, 'Choose Your Size', 'single', true, 1, 1, 1, [
                    ['name' => 'Small (7 inch)', 'price_delta' => 0, 'is_popular' => false],
                    ['name' => 'Medium (10 inch)', 'price_delta' => 250, 'is_popular' => true],
                    ['name' => 'Large (13 inch)', 'price_delta' => 550, 'is_popular' => false],
                ], $now);

                $this->seedGroup($item->id, 'Choose Your Flavour', 'single', true, 1, 1, 2, [
                    ['name' => 'All Cheese', 'price_delta' => 0, 'is_popular' => true],
                    ['name' => 'Chicken Tikka', 'price_delta' => 0, 'is_popular' => true],
                    ['name' => 'Malai Boti Surprise', 'price_delta' => 60, 'is_popular' => false],
                    ['name' => 'Dancing Fajita', 'price_delta' => 60, 'is_popular' => true],
                    ['name' => 'Smoky BBQ Ranch', 'price_delta' => 90, 'is_popular' => false],
                ], $now);

                $this->seedGroup($item->id, 'Choose Your Crust', 'single', true, 1, 1, 3, [
                    ['name' => 'Original Crust', 'price_delta' => 0, 'is_popular' => true],
                    ['name' => 'Thin Crust', 'price_delta' => 0, 'is_popular' => false],
                    ['name' => 'Cheese Stuffed Crust', 'price_delta' => 180, 'is_popular' => false],
                ], $now);

                $this->seedGroup($item->id, 'Add Extra Toppings & Dips', 'multiple', false, 0, 3, 4, [
                    ['name' => 'Extra Mozzarella Cheese', 'price_delta' => 120, 'is_popular' => true],
                    ['name' => 'Garlic Mayo Dip', 'price_delta' => 60, 'is_popular' => false],
                    ['name' => 'Jalapenos & Black Olives', 'price_delta' => 80, 'is_popular' => false],
                ], $now);
            } elseif (str_contains($name, 'burger') || str_contains($name, 'sandwich')) {
                $this->seedGroup($item->id, 'Choose Your Spice Level', 'single', true, 1, 1, 1, [
                    ['name' => 'Mild', 'price_delta' => 0, 'is_popular' => false],
                    ['name' => 'Medium (Classic)', 'price_delta' => 0, 'is_popular' => true],
                    ['name' => 'Extra Spicy', 'price_delta' => 0, 'is_popular' => false],
                ], $now);

                $this->seedGroup($item->id, 'Make It a Meal', 'multiple', false, 0, 3, 2, [
                    ['name' => 'Add Regular Fries', 'price_delta' => 150, 'is_popular' => true],
                    ['name' => 'Add Soft Drink (345ml)', 'price_delta' => 110, 'is_popular' => true],
                    ['name' => 'Add Extra Cheese Slice', 'price_delta' => 80, 'is_popular' => false],
                ], $now);
            } elseif (str_contains($name, 'biryani') || str_contains($name, 'pulao')) {
                $this->seedGroup($item->id, 'Choose Portion Size', 'single', true, 1, 1, 1, [
                    ['name' => 'Regular Plate', 'price_delta' => 0, 'is_popular' => true],
                    ['name' => 'Double / Sharing Box', 'price_delta' => 240, 'is_popular' => true],
                    ['name' => 'Family Pack (4 Persons)', 'price_delta' => 780, 'is_popular' => false],
                ], $now);

                $this->seedGroup($item->id, 'Add Sides & Extras', 'multiple', false, 0, 3, 2, [
                    ['name' => 'Zeera Raita Bowl', 'price_delta' => 70, 'is_popular' => true],
                    ['name' => 'Fresh Mint Salad', 'price_delta' => 60, 'is_popular' => false],
                    ['name' => 'Extra Shami Kabab', 'price_delta' => 90, 'is_popular' => true],
                ], $now);
            } elseif (
                str_contains($name, 'tikka') ||
                str_contains($name, 'boti') ||
                str_contains($name, 'kabab') ||
                str_contains($name, 'platter') ||
                str_contains($name, 'karahi') ||
                str_contains($name, 'handi')
            ) {
                $this->seedGroup($item->id, 'Choose Spice Level', 'single', true, 1, 1, 1, [
                    ['name' => 'Mild & Subtle', 'price_delta' => 0, 'is_popular' => false],
                    ['name' => 'Standard Masala', 'price_delta' => 0, 'is_popular' => true],
                    ['name' => 'Spicy / Desi Style', 'price_delta' => 0, 'is_popular' => true],
                ], $now);

                $this->seedGroup($item->id, 'Add Bread & Sides', 'multiple', false, 0, 3, 2, [
                    ['name' => 'Roghni Naan', 'price_delta' => 70, 'is_popular' => true],
                    ['name' => 'Garlic Naan', 'price_delta' => 90, 'is_popular' => false],
                    ['name' => 'Mint Chutney & Raita', 'price_delta' => 60, 'is_popular' => true],
                ], $now);
            } else {
                // Drinks / Desserts / Sides: optional customization
                $this->seedGroup($item->id, 'Preferences', 'multiple', false, 0, 2, 1, [
                    ['name' => 'Serve Extra Chilled', 'price_delta' => 0, 'is_popular' => true],
                    ['name' => 'Add Extra Spoon / Cup', 'price_delta' => 0, 'is_popular' => false],
                ], $now);
            }
        }
    }

    private function seedGroup(
        int $menuItemId,
        string $name,
        string $selectionType,
        bool $isRequired,
        int $minSelections,
        int $maxSelections,
        int $sortOrder,
        array $options,
        $now
    ): void {
        $groupId = DB::table('menu_item_option_groups')->insertGetId([
            'menu_item_id' => $menuItemId,
            'name' => $name,
            'selection_type' => $selectionType,
            'is_required' => $isRequired,
            'min_selections' => $minSelections,
            'max_selections' => $maxSelections,
            'sort_order' => $sortOrder,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $optOrder = 1;
        foreach ($options as $opt) {
            DB::table('menu_item_options')->insert([
                'option_group_id' => $groupId,
                'name' => $opt['name'],
                'price_delta' => $opt['price_delta'],
                'is_popular' => $opt['is_popular'],
                'is_available' => true,
                'sort_order' => $optOrder++,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }
}
