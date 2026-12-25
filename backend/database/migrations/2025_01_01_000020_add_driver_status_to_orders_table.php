<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            if (! Schema::hasColumn('orders', 'driver_status')) {
                $table->string('driver_status', 40)->nullable()->after('status')->index();
            }
            if (! Schema::hasColumn('orders', 'driver_status_updated_at')) {
                $table->timestamp('driver_status_updated_at')->nullable()->after('driver_status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            if (Schema::hasColumn('orders', 'driver_status_updated_at')) {
                $table->dropColumn('driver_status_updated_at');
            }
            if (Schema::hasColumn('orders', 'driver_status')) {
                $table->dropColumn('driver_status');
            }
        });
    }
};
