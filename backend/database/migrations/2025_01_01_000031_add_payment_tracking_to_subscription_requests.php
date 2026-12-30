<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('subscription_requests')) {
            Schema::table('subscription_requests', function (Blueprint $table) {
                if (! Schema::hasColumn('subscription_requests', 'request_type')) {
                    $table->enum('request_type', ['subscribe', 'upgrade', 'renewal', 'cancellation'])
                        ->default('subscribe')
                        ->after('target_type');
                }
                if (! Schema::hasColumn('subscription_requests', 'payment_status')) {
                    $table->enum('payment_status', ['unpaid', 'pending', 'paid', 'failed'])
                        ->default('unpaid')
                        ->after('status');
                }
                if (! Schema::hasColumn('subscription_requests', 'payment_reference')) {
                    $table->string('payment_reference', 120)->nullable()->after('payment_status');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('subscription_requests')) {
            Schema::table('subscription_requests', function (Blueprint $table) {
                foreach (['request_type', 'payment_status', 'payment_reference'] as $col) {
                    if (Schema::hasColumn('subscription_requests', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
