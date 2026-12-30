<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('packages') && ! Schema::hasColumn('packages', 'requires_cnic')) {
            Schema::table('packages', function (Blueprint $table) {
                $table->boolean('requires_cnic')->default(false)->after('is_trial');
            });
        }

        if (Schema::hasTable('subscription_requests') && ! Schema::hasColumn('subscription_requests', 'applicant_cnic')) {
            Schema::table('subscription_requests', function (Blueprint $table) {
                $table->string('applicant_cnic', 30)->nullable()->after('applicant_phone');
            });
        }

        $now = now();
        DB::table('packages')->updateOrInsert(
            ['slug' => 'restaurant-women-home-chef'],
            [
                'name' => 'Women Home Chef',
                'target_type' => 'restaurant',
                'price' => 2000,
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
                'requires_cnic' => true,
                'description' => 'Special plan to empower women home chefs with all Gold features at Rs. 2,000/month. Valid CNIC required.',
                'features' => json_encode([
                    'Unlimited allowed orders',
                    'Order Notifications',
                    'Web Portal Access',
                    'Instant Cash receive on COD Order delivery',
                    'Same day Cash receive on Digital Payments',
                    'Unlimited Menu Items',
                    'Valid CNIC card required to subscribe',
                ]),
                'is_active' => true,
                'sort_order' => 5,
                'updated_at' => $now,
                'created_at' => $now,
            ]
        );
    }

    public function down(): void
    {
        DB::table('packages')->where('slug', 'restaurant-women-home-chef')->delete();

        if (Schema::hasTable('subscription_requests') && Schema::hasColumn('subscription_requests', 'applicant_cnic')) {
            Schema::table('subscription_requests', function (Blueprint $table) {
                $table->dropColumn('applicant_cnic');
            });
        }

        if (Schema::hasTable('packages') && Schema::hasColumn('packages', 'requires_cnic')) {
            Schema::table('packages', function (Blueprint $table) {
                $table->dropColumn('requires_cnic');
            });
        }
    }
};
