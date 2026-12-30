<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('coupons')) {
            Schema::create('coupons', function (Blueprint $table) {
                $table->id();
                $table->string('code', 40)->unique();
                $table->string('title', 140);
                $table->text('description')->nullable();
                $table->enum('created_by_role', ['admin', 'vendor'])->default('admin');
                $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->enum('scope', ['platform', 'restaurant'])->default('platform');
                $table->foreignId('restaurant_id')->nullable()->constrained('restaurants')->cascadeOnDelete();
                $table->enum('audience', ['all', 'specific'])->default('all');
                $table->json('target_user_ids')->nullable();
                $table->enum('discount_type', ['fixed', 'percentage', 'free_delivery'])->default('fixed');
                $table->decimal('discount_value', 10, 2)->default(0);
                $table->decimal('min_order_amount', 10, 2)->default(0);
                $table->decimal('max_discount_amount', 10, 2)->nullable();
                $table->unsignedInteger('usage_limit_total')->nullable();
                $table->unsignedInteger('usage_limit_per_user')->nullable()->default(1);
                $table->unsignedInteger('used_count')->default(0);
                $table->boolean('is_public')->default(true);
                $table->boolean('is_active')->default(true);
                $table->enum('funding_source', ['platform', 'restaurant'])->default('platform');
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('expires_at')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('coupon_usages')) {
            Schema::create('coupon_usages', function (Blueprint $table) {
                $table->id();
                $table->foreignId('coupon_id')->constrained('coupons')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
                $table->decimal('discount_amount', 10, 2)->default(0);
                $table->decimal('delivery_discount_amount', 10, 2)->default(0);
                $table->enum('status', ['applied', 'released'])->default('applied');
                $table->timestamps();
                $table->index(['coupon_id', 'user_id', 'status']);
            });
        }

        if (! Schema::hasTable('free_delivery_offers')) {
            Schema::create('free_delivery_offers', function (Blueprint $table) {
                $table->id();
                $table->string('title', 140);
                $table->text('description')->nullable();
                $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->enum('audience', ['all', 'specific'])->default('all');
                $table->json('target_user_ids')->nullable();
                $table->enum('restaurant_scope', ['all', 'selected'])->default('all');
                $table->json('restaurant_ids')->nullable();
                $table->json('city_ids')->nullable();
                $table->json('delivery_zones')->nullable();
                $table->decimal('min_order_amount', 10, 2)->default(0);
                $table->decimal('max_distance_km', 8, 2)->nullable();
                $table->unsignedInteger('usage_limit_total')->nullable();
                $table->unsignedInteger('used_count')->default(0);
                $table->boolean('is_active')->default(true);
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('expires_at')->nullable();
                $table->timestamps();
            });
        }

        if (Schema::hasTable('menu_items')) {
            Schema::table('menu_items', function (Blueprint $table) {
                if (! Schema::hasColumn('menu_items', 'discount_type')) {
                    $table->enum('discount_type', ['fixed', 'percentage'])->nullable()->after('discount_price');
                }
                if (! Schema::hasColumn('menu_items', 'discount_value')) {
                    $table->decimal('discount_value', 10, 2)->nullable()->after('discount_type');
                }
                if (! Schema::hasColumn('menu_items', 'discount_starts_at')) {
                    $table->timestamp('discount_starts_at')->nullable()->after('discount_value');
                }
                if (! Schema::hasColumn('menu_items', 'discount_expires_at')) {
                    $table->timestamp('discount_expires_at')->nullable()->after('discount_starts_at');
                }
                if (! Schema::hasColumn('menu_items', 'discount_active')) {
                    $table->boolean('discount_active')->default(false)->after('discount_expires_at');
                }
            });
        }

        if (Schema::hasTable('orders')) {
            Schema::table('orders', function (Blueprint $table) {
                if (! Schema::hasColumn('orders', 'applied_coupon_id')) {
                    $table->foreignId('applied_coupon_id')->nullable()->after('discount_amount')->constrained('coupons')->nullOnDelete();
                }
                if (! Schema::hasColumn('orders', 'applied_coupon_code')) {
                    $table->string('applied_coupon_code', 40)->nullable()->after('applied_coupon_id');
                }
                if (! Schema::hasColumn('orders', 'applied_free_delivery_offer_id')) {
                    $table->foreignId('applied_free_delivery_offer_id')->nullable()->after('applied_coupon_code')->constrained('free_delivery_offers')->nullOnDelete();
                }
                if (! Schema::hasColumn('orders', 'applied_promotion_type')) {
                    $table->string('applied_promotion_type', 40)->nullable()->after('applied_free_delivery_offer_id');
                }
                if (! Schema::hasColumn('orders', 'platform_discount_amount')) {
                    $table->decimal('platform_discount_amount', 10, 2)->default(0)->after('applied_promotion_type');
                }
                if (! Schema::hasColumn('orders', 'restaurant_discount_amount')) {
                    $table->decimal('restaurant_discount_amount', 10, 2)->default(0)->after('platform_discount_amount');
                }
                if (! Schema::hasColumn('orders', 'delivery_discount_amount')) {
                    $table->decimal('delivery_discount_amount', 10, 2)->default(0)->after('restaurant_discount_amount');
                }
                if (! Schema::hasColumn('orders', 'delivery_cost_covered_by')) {
                    $table->string('delivery_cost_covered_by', 20)->nullable()->after('delivery_discount_amount');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('orders')) {
            Schema::table('orders', function (Blueprint $table) {
                foreach (['applied_coupon_id', 'applied_free_delivery_offer_id'] as $fk) {
                    if (Schema::hasColumn('orders', $fk)) {
                        $table->dropConstrainedForeignId($fk);
                    }
                }
                foreach ([
                    'applied_coupon_code',
                    'applied_promotion_type',
                    'platform_discount_amount',
                    'restaurant_discount_amount',
                    'delivery_discount_amount',
                    'delivery_cost_covered_by',
                ] as $col) {
                    if (Schema::hasColumn('orders', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('menu_items')) {
            Schema::table('menu_items', function (Blueprint $table) {
                foreach (['discount_type', 'discount_value', 'discount_starts_at', 'discount_expires_at', 'discount_active'] as $col) {
                    if (Schema::hasColumn('menu_items', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        Schema::dropIfExists('free_delivery_offers');
        Schema::dropIfExists('coupon_usages');
        Schema::dropIfExists('coupons');
    }
};
