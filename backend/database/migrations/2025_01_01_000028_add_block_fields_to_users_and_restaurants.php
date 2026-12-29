<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'blocked_reason')) {
                $table->string('blocked_reason', 255)->nullable()->after('is_active');
            }
            if (! Schema::hasColumn('users', 'blocked_at')) {
                $table->timestamp('blocked_at')->nullable()->after('blocked_reason');
            }
        });

        Schema::table('restaurants', function (Blueprint $table) {
            if (! Schema::hasColumn('restaurants', 'blocked_reason')) {
                $table->string('blocked_reason', 255)->nullable()->after('is_active');
            }
            if (! Schema::hasColumn('restaurants', 'blocked_at')) {
                $table->timestamp('blocked_at')->nullable()->after('blocked_reason');
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $cols = array_filter(['blocked_reason', 'blocked_at'], fn ($c) => Schema::hasColumn('users', $c));
            if ($cols) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('restaurants', function (Blueprint $table) {
            $cols = array_filter(['blocked_reason', 'blocked_at'], fn ($c) => Schema::hasColumn('restaurants', $c));
            if ($cols) {
                $table->dropColumn($cols);
            }
        });
    }
};
