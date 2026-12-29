<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('packages')) {
            Schema::table('packages', function (Blueprint $table) {
                if (! Schema::hasColumn('packages', 'max_orders')) {
                    $table->unsignedInteger('max_orders')->nullable()->after('max_limit');
                }
                if (! Schema::hasColumn('packages', 'max_menu_items')) {
                    $table->unsignedInteger('max_menu_items')->nullable()->after('max_orders');
                }
                if (! Schema::hasColumn('packages', 'web_portal_access')) {
                    $table->boolean('web_portal_access')->default(true)->after('max_menu_items');
                }
                if (! Schema::hasColumn('packages', 'order_notifications')) {
                    $table->boolean('order_notifications')->default(true)->after('web_portal_access');
                }
                if (! Schema::hasColumn('packages', 'cod_payout_label')) {
                    $table->string('cod_payout_label', 120)->default('Instant Cash receive on COD Order delivery')->after('order_notifications');
                }
                if (! Schema::hasColumn('packages', 'digital_payout_days')) {
                    $table->unsignedInteger('digital_payout_days')->default(0)->after('cod_payout_label');
                }
                if (! Schema::hasColumn('packages', 'is_trial')) {
                    $table->boolean('is_trial')->default(false)->after('digital_payout_days');
                }
            });
        }

        if (Schema::hasTable('users') && ! Schema::hasColumn('users', 'email_preferences')) {
            Schema::table('users', function (Blueprint $table) {
                $table->json('email_preferences')->nullable()->after('permissions');
            });
        }

        if (! Schema::hasTable('subscription_requests')) {
            Schema::create('subscription_requests', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('restaurant_id')->nullable()->constrained('restaurants')->nullOnDelete();
                $table->foreignId('package_id')->constrained('packages')->cascadeOnDelete();
                $table->enum('target_type', ['restaurant', 'deliveryman'])->index();
                $table->string('applicant_name', 120);
                $table->string('applicant_email', 160);
                $table->string('applicant_phone', 40);
                $table->string('business_name', 160)->nullable();
                $table->string('city', 100)->nullable();
                $table->text('notes')->nullable();
                $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending')->index();
                $table->text('admin_note')->nullable();
                $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('reviewed_at')->nullable();
                $table->timestamps();
            });
        }

        // Upsert the exact official BiteBox Rider & Restaurant subscription packages
        $now = now();
        $packages = [
            // Riders Subscription Packages (Monthly)
            [
                'slug' => 'rider-trial-7d',
                'name' => 'Trial (7 Days)',
                'target_type' => 'deliveryman',
                'price' => 0,
                'duration_days' => 7,
                'commission_rate' => 0,
                'max_limit' => null,
                'max_orders' => null,
                'max_menu_items' => null,
                'web_portal_access' => true,
                'order_notifications' => true,
                'cod_payout_label' => 'Instant Cash receive on COD Order delivery',
                'digital_payout_days' => 0,
                'is_trial' => true,
                'description' => 'Try all Gold Rider features free for 7 days.',
                'features' => json_encode([
                    'Unlimited allowed orders',
                    'Order Notifications',
                    'Web Portal Access',
                    'Instant Cash receive on COD Order delivery',
                    'Same day Cash receive on Digital Payments',
                ]),
                'is_active' => true,
                'sort_order' => 1,
            ],
            [
                'slug' => 'rider-basic',
                'name' => 'Basic',
                'target_type' => 'deliveryman',
                'price' => 0,
                'duration_days' => 30,
                'commission_rate' => 0,
                'max_limit' => 20,
                'max_orders' => 20,
                'max_menu_items' => null,
                'web_portal_access' => false,
                'order_notifications' => true,
                'cod_payout_label' => 'Instant Cash receive on COD Order delivery',
                'digital_payout_days' => 5,
                'is_trial' => false,
                'description' => 'Free starter plan for part-time riders.',
                'features' => json_encode([
                    'Max 20 allowed orders',
                    'Order Notifications',
                    'Instant Cash receive on COD Order delivery',
                    '5 Days Cash receive on Digital Payments',
                ]),
                'is_active' => true,
                'sort_order' => 2,
            ],
            [
                'slug' => 'rider-silver',
                'name' => 'Silver',
                'target_type' => 'deliveryman',
                'price' => 1500,
                'duration_days' => 30,
                'commission_rate' => 0,
                'max_limit' => 200,
                'max_orders' => 200,
                'max_menu_items' => null,
                'web_portal_access' => true,
                'order_notifications' => true,
                'cod_payout_label' => 'Instant Cash receive on COD Order delivery',
                'digital_payout_days' => 2,
                'is_trial' => false,
                'description' => 'Ideal for active riders with faster digital payouts.',
                'features' => json_encode([
                    'Max 200 allowed orders',
                    'Order Notifications',
                    'Web Portal Access',
                    'Instant Cash receive on COD Order delivery',
                    '2 Days Cash receive on Digital Payments',
                ]),
                'is_active' => true,
                'sort_order' => 3,
            ],
            [
                'slug' => 'rider-gold',
                'name' => 'Gold',
                'target_type' => 'deliveryman',
                'price' => 3000,
                'duration_days' => 30,
                'commission_rate' => 0,
                'max_limit' => null,
                'max_orders' => null,
                'max_menu_items' => null,
                'web_portal_access' => true,
                'order_notifications' => true,
                'cod_payout_label' => 'Instant Cash receive on COD Order delivery',
                'digital_payout_days' => 0,
                'is_trial' => false,
                'description' => 'Unlimited orders and same-day digital payouts for full-time riders.',
                'features' => json_encode([
                    'Unlimited allowed orders',
                    'Order Notifications',
                    'Web Portal Access',
                    'Instant Cash receive on COD Order delivery',
                    'Same day Cash receive on Digital Payments',
                ]),
                'is_active' => true,
                'sort_order' => 4,
            ],
            // Restaurants Subscription Packages (Monthly)
            [
                'slug' => 'restaurant-trial-7d',
                'name' => 'Trial (7 Days)',
                'target_type' => 'restaurant',
                'price' => 0,
                'duration_days' => 7,
                'commission_rate' => 0,
                'max_limit' => null,
                'max_orders' => null,
                'max_menu_items' => null,
                'web_portal_access' => true,
                'order_notifications' => true,
                'cod_payout_label' => 'Instant Cash receive on COD Order delivery',
                'digital_payout_days' => 0,
                'is_trial' => true,
                'description' => 'Try all Gold Restaurant features free for 7 days.',
                'features' => json_encode([
                    'Unlimited allowed orders',
                    'Order Notifications',
                    'Web Portal Access',
                    'Instant Cash receive on COD Order delivery',
                    'Same day Cash receive on Digital Payments',
                    'Unlimited Menu Items',
                ]),
                'is_active' => true,
                'sort_order' => 1,
            ],
            [
                'slug' => 'restaurant-basic',
                'name' => 'Basic',
                'target_type' => 'restaurant',
                'price' => 0,
                'duration_days' => 30,
                'commission_rate' => 0,
                'max_limit' => 20,
                'max_orders' => 20,
                'max_menu_items' => 10,
                'web_portal_access' => false,
                'order_notifications' => true,
                'cod_payout_label' => 'Instant Cash receive on COD Order delivery',
                'digital_payout_days' => 5,
                'is_trial' => false,
                'description' => 'Free starter plan for small restaurants and home kitchens.',
                'features' => json_encode([
                    'Max 20 allowed orders',
                    'Order Notifications',
                    'Instant Cash receive on COD Order delivery',
                    '5 Days Cash receive on Digital Payments',
                    '10 Menu Items',
                ]),
                'is_active' => true,
                'sort_order' => 2,
            ],
            [
                'slug' => 'restaurant-silver',
                'name' => 'Silver',
                'target_type' => 'restaurant',
                'price' => 2500,
                'duration_days' => 30,
                'commission_rate' => 0,
                'max_limit' => 100,
                'max_orders' => 100,
                'max_menu_items' => 25,
                'web_portal_access' => true,
                'order_notifications' => true,
                'cod_payout_label' => 'Instant Cash receive on COD Order delivery',
                'digital_payout_days' => 2,
                'is_trial' => false,
                'description' => 'Growing restaurants with web portal access and 2-day digital payouts.',
                'features' => json_encode([
                    'Max 100 allowed orders',
                    'Order Notifications',
                    'Web Portal Access',
                    'Instant Cash receive on COD Order delivery',
                    '2 Days Cash receive on Digital Payments',
                    '25 Menu Items',
                ]),
                'is_active' => true,
                'sort_order' => 3,
            ],
            [
                'slug' => 'restaurant-gold',
                'name' => 'Gold',
                'target_type' => 'restaurant',
                'price' => 4000,
                'duration_days' => 30,
                'commission_rate' => 0,
                'max_limit' => null,
                'max_orders' => null,
                'max_menu_items' => null,
                'web_portal_access' => true,
                'order_notifications' => true,
                'cod_payout_label' => 'Instant Cash receive on COD Order delivery',
                'digital_payout_days' => 0,
                'is_trial' => false,
                'description' => 'Unlimited orders, unlimited menu items, and same-day digital payouts.',
                'features' => json_encode([
                    'Unlimited allowed orders',
                    'Order Notifications',
                    'Web Portal Access',
                    'Instant Cash receive on COD Order delivery',
                    'Same day Cash receive on Digital Payments',
                    'Unlimited Menu Items',
                ]),
                'is_active' => true,
                'sort_order' => 4,
            ],
        ];

        // Deactivate legacy starter slugs so the storefront displays the exact 8 official plans
        $officialSlugs = array_column($packages, 'slug');
        DB::table('packages')->whereNotIn('slug', $officialSlugs)->update(['is_active' => false]);

        foreach ($packages as $pkg) {
            DB::table('packages')->updateOrInsert(
                ['slug' => $pkg['slug']],
                array_merge($pkg, ['updated_at' => $now, 'created_at' => $now])
            );
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('subscription_requests');

        if (Schema::hasTable('users') && Schema::hasColumn('users', 'email_preferences')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('email_preferences');
            });
        }

        if (Schema::hasTable('packages')) {
            Schema::table('packages', function (Blueprint $table) {
                $cols = [
                    'max_orders',
                    'max_menu_items',
                    'web_portal_access',
                    'order_notifications',
                    'cod_payout_label',
                    'digital_payout_days',
                    'is_trial',
                ];
                foreach ($cols as $col) {
                    if (Schema::hasColumn('packages', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
