<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $now = now();

        // ------------------------------------------------------------------
        // 1. Cities (Sukkur Active; Karachi, Lahore, Multan Inactive)
        // ------------------------------------------------------------------
        $citiesData = [
            [
                'name' => 'Sukkur',
                'slug' => 'sukkur',
                'region' => 'Southern Region',
                'country_code' => 'PK',
                'latitude' => 27.7052000,
                'longitude' => 68.8574000,
                'default_delivery_fee' => 80.00,
                'per_km_delivery_fee' => 15.00,
                'max_delivery_radius_km' => 12.00,
                'currency_code' => 'PKR',
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Karachi',
                'slug' => 'karachi',
                'region' => 'Southern Region',
                'country_code' => 'PK',
                'latitude' => 24.8607000,
                'longitude' => 67.0011000,
                'default_delivery_fee' => 120.00,
                'per_km_delivery_fee' => 20.00,
                'max_delivery_radius_km' => 15.00,
                'currency_code' => 'PKR',
                'is_active' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Lahore',
                'slug' => 'lahore',
                'region' => 'Central Region',
                'country_code' => 'PK',
                'latitude' => 31.5204000,
                'longitude' => 74.3587000,
                'default_delivery_fee' => 110.00,
                'per_km_delivery_fee' => 20.00,
                'max_delivery_radius_km' => 15.00,
                'currency_code' => 'PKR',
                'is_active' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Multan',
                'slug' => 'multan',
                'region' => 'Central Region',
                'country_code' => 'PK',
                'latitude' => 30.1575000,
                'longitude' => 71.5249000,
                'default_delivery_fee' => 90.00,
                'per_km_delivery_fee' => 15.00,
                'max_delivery_radius_km' => 12.00,
                'currency_code' => 'PKR',
                'is_active' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ];

        DB::table('cities')->insert($citiesData);

        $sukkurId = DB::table('cities')->where('slug', 'sukkur')->value('id');

        // ------------------------------------------------------------------
        // 2. Demo Admin, Demo Customer & Vendor Accounts
        // ------------------------------------------------------------------
        $adminId = DB::table('users')->insertGetId([
            'name' => 'BiteBox Admin',
            'email' => 'admin@bitebox.pk',
            'phone' => '03000000001',
            'role' => 'admin',
            'city_id' => $sukkurId,
            'is_active' => true,
            'email_verified_at' => $now,
            'password' => Hash::make('Password123!'),
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $customerId = DB::table('users')->insertGetId([
            'name' => 'Ali Raza',
            'email' => 'customer@bitebox.pk',
            'phone' => '03001234567',
            'role' => 'customer',
            'city_id' => $sukkurId,
            'is_active' => true,
            'email_verified_at' => $now,
            'password' => Hash::make('Password123!'),
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $primaryAddressId = DB::table('user_addresses')->insertGetId([
            'user_id' => $customerId,
            'city_id' => $sukkurId,
            'label' => 'Home',
            'recipient_name' => 'Ali Raza',
            'phone' => '03001234567',
            'street_address' => 'House 14-B, Block C, Cooperative Housing Society',
            'area' => 'Military Road',
            'landmark' => 'Near Public School Park',
            'latitude' => 27.7165000,
            'longitude' => 68.8421000,
            'is_default' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        DB::table('user_addresses')->insert([
            'user_id' => $customerId,
            'city_id' => $sukkurId,
            'label' => 'Office',
            'recipient_name' => 'Ali Raza',
            'phone' => '03001234567',
            'street_address' => '2nd Floor, Riverfront Plaza, Bunder Road',
            'area' => 'Bunder Road',
            'landmark' => 'Opposite City Park',
            'latitude' => 27.6982000,
            'longitude' => 68.8655000,
            'is_default' => false,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        // ------------------------------------------------------------------
        // 3. Restaurants, Branches, Categories & Menu Items (Sukkur)
        // ------------------------------------------------------------------
        $restaurants = [
            [
                'owner' => [
                    'name' => 'Kamran Qureshi',
                    'email' => 'bundergrill@bitebox.pk',
                    'phone' => '03011110001',
                ],
                'name' => 'Bunder Road Grill & BBQ',
                'description' => 'Charcoal-grilled tikka, seekh kababs, and smoky platters prepared fresh over live coals every evening.',
                'cuisine_type' => 'BBQ & Grill',
                'phone' => '071-5612001',
                'food_authority_license_no' => 'FA-SKR-2025-1041',
                'logo_url' => null,
                'banner_url' => null,
                'min_order_amount' => 450.00,
                'delivery_fee' => 80.00,
                'estimated_delivery_minutes' => 35,
                'rating' => 4.80,
                'total_reviews' => 246,
                'is_featured' => true,
                'branch' => [
                    'branch_name' => 'Bunder Road Main',
                    'address' => 'Plot 22, Riverfront Food Strip, Bunder Road',
                    'area' => 'Bunder Road',
                    'latitude' => 27.6991000,
                    'longitude' => 68.8648000,
                ],
                'categories' => [
                    'BBQ' => [
                        ['name' => 'Chicken Tikka (Quarter)', 'description' => 'Spicy charcoal-grilled leg or chest piece served with mint chutney.', 'price' => 380, 'discount_price' => 340, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Malai Boti Plate (8 pcs)', 'description' => 'Creamy boneless chicken cubes marinated in mild spices and roasted over coals.', 'price' => 650, 'discount_price' => null, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Beef Seekh Kabab (4 pcs)', 'description' => 'Juicy minced beef skewers seasoned with herbs and green chilies.', 'price' => 560, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                        ['name' => 'Bunder Special BBQ Platter', 'description' => 'Tikka, 4 Malai Boti, 2 Seekh Kababs, 2 Naan, raita, and salad.', 'price' => 1650, 'discount_price' => 1490, 'is_featured' => true, 'image_url' => null],
                    ],
                    'Drinks' => [
                        ['name' => 'Fresh Mint Margarita', 'description' => 'Chilled lemon, fresh mint, soda, and black salt.', 'price' => 220, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                        ['name' => 'Mineral Water (1.5L)', 'description' => 'Chilled sealed drinking water bottle.', 'price' => 120, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                    'Desserts' => [
                        ['name' => 'Shahi Kheer Cup', 'description' => 'Slow-cooked rice pudding topped with pistachios and almonds.', 'price' => 240, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                ],
            ],
            [
                'owner' => [
                    'name' => 'Faisal Memon',
                    'email' => 'biryanihouse@bitebox.pk',
                    'phone' => '03011110002',
                ],
                'name' => 'Military Road Biryani House',
                'description' => 'Aromatic dum-style biryani, tender pulao, and traditional raita served piping hot all day.',
                'cuisine_type' => 'Biryani & Desi',
                'phone' => '071-5612002',
                'food_authority_license_no' => 'FA-SKR-2025-1088',
                'logo_url' => null,
                'banner_url' => null,
                'min_order_amount' => 300.00,
                'delivery_fee' => 70.00,
                'estimated_delivery_minutes' => 25,
                'rating' => 4.70,
                'total_reviews' => 412,
                'is_featured' => true,
                'branch' => [
                    'branch_name' => 'Military Road Branch',
                    'address' => 'Shop 8, Main Commercial Strip, Military Road',
                    'area' => 'Military Road',
                    'latitude' => 27.7152000,
                    'longitude' => 68.8439000,
                ],
                'categories' => [
                    'Biryani' => [
                        ['name' => 'Chicken Biryani (Single)', 'description' => 'Fragrant basmati rice layered with spiced chicken and potato.', 'price' => 320, 'discount_price' => 290, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Chicken Biryani (Double)', 'description' => 'Generous portion with 2 chicken pieces, ideal for sharing.', 'price' => 580, 'discount_price' => null, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Beef Nali Biryani', 'description' => 'Rich slow-braised beef biryani infused with saffron and whole spices.', 'price' => 520, 'discount_price' => null, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Yakhni Chicken Pulao', 'description' => 'Mild bone-broth rice cooked with whole garam masala and tender chicken.', 'price' => 350, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                    'Drinks' => [
                        ['name' => 'Zeera Raita Bowl', 'description' => 'Chilled yogurt whisked with roasted cumin and herbs.', 'price' => 90, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                        ['name' => 'Soft Drink Can (250ml)', 'description' => 'Assorted chilled carbonated beverage.', 'price' => 110, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                    'Desserts' => [
                        ['name' => 'Zarda Sweet Rice', 'description' => 'Traditional saffron sweet rice garnished with khoya and nuts.', 'price' => 210, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                ],
            ],
            [
                'owner' => [
                    'name' => 'Sana Tariq',
                    'email' => 'barragecafe@bitebox.pk',
                    'phone' => '03011110003',
                ],
                'name' => 'Barrage View Cafe',
                'description' => 'Modern burgers, loaded fries, iced coffees, and handcrafted desserts overlooking the river.',
                'cuisine_type' => 'Cafe & Fast Food',
                'phone' => '071-5612003',
                'food_authority_license_no' => 'FA-SKR-2025-1102',
                'logo_url' => null,
                'banner_url' => null,
                'min_order_amount' => 400.00,
                'delivery_fee' => 80.00,
                'estimated_delivery_minutes' => 30,
                'rating' => 4.65,
                'total_reviews' => 189,
                'is_featured' => true,
                'branch' => [
                    'branch_name' => 'Barrage Road Branch',
                    'address' => 'Level 1, Barrage Promenade, Barrage Road',
                    'area' => 'Barrage Road',
                    'latitude' => 27.6948000,
                    'longitude' => 68.8473000,
                ],
                'categories' => [
                    'Fast Food' => [
                        ['name' => 'Classic Smash Burger', 'description' => 'Double smashed beef patty, cheddar, caramelized onions, and house sauce.', 'price' => 620, 'discount_price' => 560, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Crispy Zinger Burger', 'description' => 'Crunchy spiced chicken fillet with coleslaw and garlic mayo.', 'price' => 480, 'discount_price' => null, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Club Sandwich Deluxe', 'description' => 'Triple-layer toasted sandwich with chicken, egg, cheese, and fries.', 'price' => 540, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                        ['name' => 'Loaded Chicken Fries', 'description' => 'Golden fries topped with smoked chicken, jalapenos, and cheese sauce.', 'price' => 460, 'discount_price' => null, 'is_featured' => true, 'image_url' => null],
                    ],
                    'Drinks' => [
                        ['name' => 'Iced Caramel Latte', 'description' => 'Espresso poured over cold milk, caramel syrup, and ice.', 'price' => 380, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                        ['name' => 'Oreo Thick Shake', 'description' => 'Rich vanilla ice cream blended with crushed cookies.', 'price' => 420, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                    'Desserts' => [
                        ['name' => 'Molten Lava Cake', 'description' => 'Warm chocolate cake with a gooey dark chocolate center.', 'price' => 450, 'discount_price' => 390, 'is_featured' => true, 'image_url' => null],
                    ],
                ],
            ],
            [
                'owner' => [
                    'name' => 'Bilal Shaikh',
                    'email' => 'clocktowerpizza@bitebox.pk',
                    'phone' => '03011110004',
                ],
                'name' => 'Clock Tower Pizza & Fast Food',
                'description' => 'Oven-baked cheesy pizzas, crispy wings, and family value combos near the city center.',
                'cuisine_type' => 'Pizza & Fast Food',
                'phone' => '071-5612004',
                'food_authority_license_no' => 'FA-SKR-2025-1145',
                'logo_url' => null,
                'banner_url' => null,
                'min_order_amount' => 500.00,
                'delivery_fee' => 80.00,
                'estimated_delivery_minutes' => 40,
                'rating' => 4.55,
                'total_reviews' => 305,
                'is_featured' => false,
                'branch' => [
                    'branch_name' => 'Clock Tower Branch',
                    'address' => 'Corner Plaza, Near Clock Tower Chowk',
                    'area' => 'Clock Tower',
                    'latitude' => 27.7031000,
                    'longitude' => 68.8672000,
                ],
                'categories' => [
                    'Fast Food' => [
                        ['name' => 'Chicken Tikka Pizza (Medium)', 'description' => '10-inch hand-tossed crust topped with spiced tikka chicken and mozzarella.', 'price' => 1150, 'discount_price' => 990, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Fajita Sicilian Pizza (Large)', 'description' => '13-inch pizza loaded with marinated chicken, olives, and bell peppers.', 'price' => 1590, 'discount_price' => null, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Crown Crust Pizza (Medium)', 'description' => 'Signature cheese-stuffed crown crust with creamy chicken chunks.', 'price' => 1350, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                        ['name' => 'Oven-Baked Wings (6 pcs)', 'description' => 'Smoky BBQ glazed chicken wings with garlic dip.', 'price' => 490, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                    'Drinks' => [
                        ['name' => 'Cold Drink (1.5L)', 'description' => 'Family-size chilled soft drink bottle.', 'price' => 230, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                        ['name' => 'Peach Iced Tea', 'description' => 'Chilled brewed tea infused with sweet peach.', 'price' => 210, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                    'Desserts' => [
                        ['name' => 'Chocolate Fudge Brownie', 'description' => 'Dense cocoa brownie drizzled with chocolate ganache.', 'price' => 290, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                ],
            ],
            [
                'owner' => [
                    'name' => 'Imran Afridi',
                    'email' => 'citykarahi@bitebox.pk',
                    'phone' => '03011110005',
                ],
                'name' => 'City Karahi & Shinwari',
                'description' => 'Authentic wok-seared karahi, dumba shinwari, fresh tandoori naan, and classic sweet lassi.',
                'cuisine_type' => 'Karahi & Traditional',
                'phone' => '071-5612005',
                'food_authority_license_no' => 'FA-SKR-2025-1190',
                'logo_url' => null,
                'banner_url' => null,
                'min_order_amount' => 600.00,
                'delivery_fee' => 90.00,
                'estimated_delivery_minutes' => 45,
                'rating' => 4.85,
                'total_reviews' => 278,
                'is_featured' => true,
                'branch' => [
                    'branch_name' => 'Station Road Main',
                    'address' => 'Plot 11, Opp. City Park, Station Road',
                    'area' => 'Station Road',
                    'latitude' => 27.7098000,
                    'longitude' => 68.8591000,
                ],
                'categories' => [
                    'BBQ' => [
                        ['name' => 'Chicken Peshawari Karahi (Half)', 'description' => 'Fresh tomato-based wok karahi cooked with ginger, green chilies, and black pepper.', 'price' => 1150, 'discount_price' => 1050, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Mutton Shinwari Karahi (Half)', 'description' => 'Tender bone-in mutton seared in tomatoes, rock salt, and aromatic fat.', 'price' => 1950, 'discount_price' => null, 'is_featured' => true, 'image_url' => null],
                        ['name' => 'Chicken White Handi (Half)', 'description' => 'Velvety creamy boneless chicken handi finished with white pepper.', 'price' => 1280, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                        ['name' => 'Roghni Naan (2 pcs)', 'description' => 'Soft tandoor-baked flatbread brushed with butter and sesame seeds.', 'price' => 140, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                    'Drinks' => [
                        ['name' => 'Traditional Sweet Lassi', 'description' => 'Thick hand-churned yogurt drink served chilled.', 'price' => 230, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                        ['name' => 'Fresh Lime Soda', 'description' => 'Sparkling soda with squeezed fresh lime.', 'price' => 160, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                    'Desserts' => [
                        ['name' => 'Gulab Jamun (3 pcs)', 'description' => 'Warm milk-solid dumplings soaked in cardamom rose syrup.', 'price' => 220, 'discount_price' => null, 'is_featured' => false, 'image_url' => null],
                    ],
                ],
            ],
        ];

        $sampleOrderItems = [];
        $sampleRestaurantId = null;
        $sampleBranchId = null;

        foreach ($restaurants as $index => $data) {
            $ownerId = DB::table('users')->insertGetId([
                'name' => $data['owner']['name'],
                'email' => $data['owner']['email'],
                'phone' => $data['owner']['phone'],
                'role' => 'vendor',
                'city_id' => $sukkurId,
                'is_active' => true,
                'email_verified_at' => $now,
                'password' => Hash::make('Password123!'),
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $restaurantId = DB::table('restaurants')->insertGetId([
                'owner_id' => $ownerId,
                'city_id' => $sukkurId,
                'name' => $data['name'],
                'slug' => Str::slug($data['name']),
                'description' => $data['description'],
                'cuisine_type' => $data['cuisine_type'],
                'phone' => $data['phone'],
                'food_authority_license_no' => $data['food_authority_license_no'],
                'logo_url' => $data['logo_url'],
                'banner_url' => $data['banner_url'],
                'commission_rate' => 0.00,
                'is_zero_commission' => true,
                'min_order_amount' => $data['min_order_amount'],
                'delivery_fee' => $data['delivery_fee'],
                'estimated_delivery_minutes' => $data['estimated_delivery_minutes'],
                'rating' => $data['rating'],
                'total_reviews' => $data['total_reviews'],
                'is_featured' => $data['is_featured'],
                'is_open' => true,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $branchId = DB::table('restaurant_branches')->insertGetId([
                'restaurant_id' => $restaurantId,
                'city_id' => $sukkurId,
                'branch_name' => $data['branch']['branch_name'],
                'address' => $data['branch']['address'],
                'area' => $data['branch']['area'],
                'phone' => $data['phone'],
                'latitude' => $data['branch']['latitude'],
                'longitude' => $data['branch']['longitude'],
                'opens_at' => '11:00:00',
                'closes_at' => '23:59:00',
                'delivery_radius_km' => 10.00,
                'is_primary' => true,
                'is_open' => true,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $catOrder = 1;
            foreach ($data['categories'] as $categoryName => $items) {
                $categoryId = DB::table('menu_categories')->insertGetId([
                    'restaurant_id' => $restaurantId,
                    'name' => $categoryName,
                    'slug' => Str::slug($categoryName),
                    'sort_order' => $catOrder++,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);

                $itemOrder = 1;
                foreach ($items as $item) {
                    $menuItemId = DB::table('menu_items')->insertGetId([
                        'restaurant_id' => $restaurantId,
                        'menu_category_id' => $categoryId,
                        'name' => $item['name'],
                        'slug' => Str::slug($item['name']),
                        'description' => $item['description'],
                        'price' => $item['price'],
                        'discount_price' => $item['discount_price'],
                        'image_url' => $item['image_url'],
                        'is_available' => true,
                        'is_featured' => $item['is_featured'],
                        'is_vegetarian' => false,
                        'sort_order' => $itemOrder++,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);

                    if ($index === 0 && count($sampleOrderItems) < 2) {
                        $sampleOrderItems[] = [
                            'menu_item_id' => $menuItemId,
                            'item_name' => $item['name'],
                            'unit_price' => $item['discount_price'] ?? $item['price'],
                        ];
                    }
                }
            }

            if ($index === 0) {
                $sampleRestaurantId = $restaurantId;
                $sampleBranchId = $branchId;
            }
        }

        // ------------------------------------------------------------------
        // 4. One Completed Sample COD Order (for Profile History testing)
        // ------------------------------------------------------------------
        $subtotal = ($sampleOrderItems[0]['unit_price'] * 2) + $sampleOrderItems[1]['unit_price'];
        $deliveryFee = 80.00;
        $totalAmount = $subtotal + $deliveryFee;

        $orderId = DB::table('orders')->insertGetId([
            'order_number' => 'BB-10001',
            'customer_id' => $customerId,
            'restaurant_id' => $sampleRestaurantId,
            'branch_id' => $sampleBranchId,
            'city_id' => $sukkurId,
            'rider_id' => null,
            'address_id' => $primaryAddressId,
            'delivery_recipient_name' => 'Ali Raza',
            'delivery_phone' => '03001234567',
            'delivery_address' => 'House 14-B, Block C, Cooperative Housing Society',
            'delivery_area' => 'Military Road',
            'delivery_landmark' => 'Near Public School Park',
            'delivery_latitude' => 27.7165000,
            'delivery_longitude' => 68.8421000,
            'subtotal' => $subtotal,
            'delivery_fee' => $deliveryFee,
            'discount_amount' => 0.00,
            'tax_amount' => 0.00,
            'total_amount' => $totalAmount,
            'payment_method' => 'cod',
            'payment_status' => 'collected',
            'status' => 'delivered',
            'customer_notes' => 'Extra mint chutney please.',
            'placed_at' => $now->copy()->subDays(2),
            'delivered_at' => $now->copy()->subDays(2)->addMinutes(38),
            'created_at' => $now->copy()->subDays(2),
            'updated_at' => $now->copy()->subDays(2)->addMinutes(38),
        ]);

        DB::table('order_items')->insert([
            [
                'order_id' => $orderId,
                'menu_item_id' => $sampleOrderItems[0]['menu_item_id'],
                'item_name' => $sampleOrderItems[0]['item_name'],
                'unit_price' => $sampleOrderItems[0]['unit_price'],
                'quantity' => 2,
                'total_price' => $sampleOrderItems[0]['unit_price'] * 2,
                'special_instructions' => 'Well done',
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'order_id' => $orderId,
                'menu_item_id' => $sampleOrderItems[1]['menu_item_id'],
                'item_name' => $sampleOrderItems[1]['item_name'],
                'unit_price' => $sampleOrderItems[1]['unit_price'],
                'quantity' => 1,
                'total_price' => $sampleOrderItems[1]['unit_price'],
                'special_instructions' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        DB::table('order_status_logs')->insert([
            ['order_id' => $orderId, 'status' => 'pending', 'changed_by' => $customerId, 'note' => 'Order placed via COD', 'created_at' => $now->copy()->subDays(2)],
            ['order_id' => $orderId, 'status' => 'confirmed', 'changed_by' => $adminId, 'note' => 'Restaurant confirmed order', 'created_at' => $now->copy()->subDays(2)->addMinutes(3)],
            ['order_id' => $orderId, 'status' => 'preparing', 'changed_by' => $adminId, 'note' => 'Kitchen preparing items', 'created_at' => $now->copy()->subDays(2)->addMinutes(10)],
            ['order_id' => $orderId, 'status' => 'out_for_delivery', 'changed_by' => $adminId, 'note' => 'Rider picked up order', 'created_at' => $now->copy()->subDays(2)->addMinutes(24)],
            ['order_id' => $orderId, 'status' => 'delivered', 'changed_by' => $adminId, 'note' => 'Delivered and cash collected', 'created_at' => $now->copy()->subDays(2)->addMinutes(38)],
        ]);

        DB::table('payments')->insert([
            'order_id' => $orderId,
            'user_id' => $customerId,
            'payment_method' => 'cod',
            'status' => 'collected',
            'amount' => $totalAmount,
            'currency_code' => 'PKR',
            'transaction_reference' => 'COD-BB-10001',
            'collected_by' => $adminId,
            'collected_at' => $now->copy()->subDays(2)->addMinutes(38),
            'metadata' => json_encode(['note' => 'Cash collected on delivery']),
            'created_at' => $now->copy()->subDays(2),
            'updated_at' => $now->copy()->subDays(2)->addMinutes(38),
        ]);
    }
}
