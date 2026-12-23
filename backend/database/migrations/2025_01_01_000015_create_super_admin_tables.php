<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('system_settings')) {
            Schema::create('system_settings', function (Blueprint $table) {
                $table->id();
                $table->string('key', 100)->unique();
                $table->text('value')->nullable();
                $table->timestamps();
            });
        }

        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'is_super_admin')) {
                $table->boolean('is_super_admin')->default(false)->after('role');
            }
            if (! Schema::hasColumn('users', 'permissions')) {
                $table->json('permissions')->nullable()->after('is_super_admin');
            }
            if (! Schema::hasColumn('users', 'client_score')) {
                $table->decimal('client_score', 3, 2)->default(5.00)->after('is_active');
            }
            if (! Schema::hasColumn('users', 'phone_verified_at')) {
                $table->timestamp('phone_verified_at')->nullable()->after('email_verified_at');
            }
            if (! Schema::hasColumn('users', 'is_online')) {
                $table->boolean('is_online')->default(false)->after('client_score');
            }
        });

        Schema::table('restaurants', function (Blueprint $table) {
            if (! Schema::hasColumn('restaurants', 'subscription_plan')) {
                $table->string('subscription_plan', 40)->default('free')->after('is_zero_commission');
            }
            if (! Schema::hasColumn('restaurants', 'subscription_status')) {
                $table->string('subscription_status', 30)->default('active')->after('subscription_plan');
            }
            if (! Schema::hasColumn('restaurants', 'subscription_ends_at')) {
                $table->date('subscription_ends_at')->nullable()->after('subscription_status');
            }
        });

        Schema::table('orders', function (Blueprint $table) {
            if (! Schema::hasColumn('orders', 'pickup_time')) {
                $table->timestamp('pickup_time')->nullable()->after('placed_at');
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_settings');

        Schema::table('orders', function (Blueprint $table) {
            if (Schema::hasColumn('orders', 'pickup_time')) {
                $table->dropColumn('pickup_time');
            }
        });

        Schema::table('restaurants', function (Blueprint $table) {
            foreach (['subscription_ends_at', 'subscription_status', 'subscription_plan'] as $col) {
                if (Schema::hasColumn('restaurants', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::table('users', function (Blueprint $table) {
            foreach (['is_online', 'phone_verified_at', 'client_score', 'permissions', 'is_super_admin'] as $col) {
                if (Schema::hasColumn('users', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
