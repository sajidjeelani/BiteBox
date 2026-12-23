<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cities', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('slug', 100)->unique();
            $table->string('region', 100)->nullable();
            $table->string('country_code', 2)->default('PK');
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->decimal('default_delivery_fee', 10, 2)->default(100.00);
            $table->decimal('per_km_delivery_fee', 10, 2)->default(20.00);
            $table->decimal('max_delivery_radius_km', 6, 2)->default(12.00);
            $table->string('currency_code', 3)->default('PKR');
            $table->boolean('is_active')->default(false)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cities');
    }
};
