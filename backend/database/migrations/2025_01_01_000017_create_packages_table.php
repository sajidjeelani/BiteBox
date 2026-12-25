<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('packages')) {
            Schema::create('packages', function (Blueprint $table) {
                $table->id();
                $table->string('name', 120);
                $table->string('slug', 140)->unique();
                $table->enum('target_type', ['restaurant', 'deliveryman'])->index();
                $table->decimal('price', 10, 2)->default(0);
                $table->unsignedInteger('duration_days')->default(30);
                $table->decimal('commission_rate', 5, 2)->default(0);
                $table->unsignedInteger('max_limit')->nullable();
                $table->text('description')->nullable();
                $table->json('features')->nullable();
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestamps();
            });
        }

        if (Schema::hasTable('restaurants') && ! Schema::hasColumn('restaurants', 'package_id')) {
            Schema::table('restaurants', function (Blueprint $table) {
                $table->foreignId('package_id')
                    ->nullable()
                    ->after('subscription_plan')
                    ->constrained('packages')
                    ->nullOnDelete();
            });
        }

        if (Schema::hasTable('driver_profiles') && ! Schema::hasColumn('driver_profiles', 'package_id')) {
            Schema::table('driver_profiles', function (Blueprint $table) {
                $table->foreignId('package_id')
                    ->nullable()
                    ->after('user_id')
                    ->constrained('packages')
                    ->nullOnDelete();
                $table->timestamp('package_assigned_at')->nullable()->after('package_id');
            });
        }

        // Seed starter dynamic packages only if table is empty
        if (DB::table('packages')->count() === 0) {
            $now = now();
            $defaults = [
                [
                    'name' => 'Free',
                    'slug' => 'free',
                    'target_type' => 'restaurant',
                    'price' => 0,
                    'duration_days' => 0,
                    'commission_rate' => 0,
                    'max_limit' => 25,
                    'description' => 'Basic listing to get started on BiteBox.',
                    'features' => json_encode(['Up to 25 menu items', '0% commission on orders', 'Standard listing']),
                    'is_active' => true,
                    'sort_order' => 1,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'name' => 'Starter',
                    'slug' => 'starter',
                    'target_type' => 'restaurant',
                    'price' => 2500,
                    'duration_days' => 30,
                    'commission_rate' => 0,
                    'max_limit' => 100,
                    'description' => 'Growing restaurants with extended menu and promotions.',
                    'features' => json_encode(['Up to 100 menu items', '0% commission on orders', 'Priority support', 'Ad discounts']),
                    'is_active' => true,
                    'sort_order' => 2,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'name' => 'Pro',
                    'slug' => 'pro',
                    'target_type' => 'restaurant',
                    'price' => 5000,
                    'duration_days' => 30,
                    'commission_rate' => 0,
                    'max_limit' => null,
                    'description' => 'Full platform access for high-volume restaurants.',
                    'features' => json_encode(['Unlimited menu items', '0% commission on orders', 'Featured homepage badge', 'Dedicated account support']),
                    'is_active' => true,
                    'sort_order' => 3,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'name' => 'Basic Rider',
                    'slug' => 'basic-rider',
                    'target_type' => 'deliveryman',
                    'price' => 0,
                    'duration_days' => 30,
                    'commission_rate' => 0,
                    'max_limit' => 15,
                    'description' => 'Standard rider plan for part-time delivery partners.',
                    'features' => json_encode(['Up to 15 orders/day', 'Standard dispatch priority']),
                    'is_active' => true,
                    'sort_order' => 1,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'name' => 'Pro Rider',
                    'slug' => 'pro-rider',
                    'target_type' => 'deliveryman',
                    'price' => 1000,
                    'duration_days' => 30,
                    'commission_rate' => 0,
                    'max_limit' => null,
                    'description' => 'Full-time rider plan with unlimited daily orders.',
                    'features' => json_encode(['Unlimited daily orders', 'Priority order dispatch', 'Verified pro badge']),
                    'is_active' => true,
                    'sort_order' => 2,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ];

            DB::table('packages')->insert($defaults);

            // Backfill existing restaurants to match their current subscription_plan slug
            $pkgBySlug = DB::table('packages')->where('target_type', 'restaurant')->pluck('id', 'slug');
            foreach ($pkgBySlug as $slug => $pkgId) {
                DB::table('restaurants')
                    ->where('subscription_plan', $slug)
                    ->whereNull('package_id')
                    ->update(['package_id' => $pkgId]);
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('driver_profiles') && Schema::hasColumn('driver_profiles', 'package_id')) {
            Schema::table('driver_profiles', function (Blueprint $table) {
                $table->dropConstrainedForeignId('package_id');
                $table->dropColumn('package_assigned_at');
            });
        }

        if (Schema::hasTable('restaurants') && Schema::hasColumn('restaurants', 'package_id')) {
            Schema::table('restaurants', function (Blueprint $table) {
                $table->dropConstrainedForeignId('package_id');
            });
        }

        Schema::dropIfExists('packages');
    }
};
