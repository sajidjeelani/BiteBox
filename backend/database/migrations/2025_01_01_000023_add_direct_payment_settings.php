<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('restaurants', function (Blueprint $table) {
            if (! Schema::hasColumn('restaurants', 'allow_direct_payment')) {
                $table->boolean('allow_direct_payment')->default(false)->after('payment_settings');
            }
        });

        Schema::table('driver_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('driver_profiles', 'allow_direct_payment')) {
                $table->boolean('allow_direct_payment')->default(false)->after('approved_at');
            }
            if (! Schema::hasColumn('driver_profiles', 'payment_settings')) {
                $table->json('payment_settings')->nullable()->after('allow_direct_payment');
            }
        });
    }

    public function down(): void
    {
        Schema::table('driver_profiles', function (Blueprint $table) {
            foreach (['payment_settings', 'allow_direct_payment'] as $col) {
                if (Schema::hasColumn('driver_profiles', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::table('restaurants', function (Blueprint $table) {
            if (Schema::hasColumn('restaurants', 'allow_direct_payment')) {
                $table->dropColumn('allow_direct_payment');
            }
        });
    }
};
