<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('restaurant_branches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
            $table->foreignId('city_id')->constrained('cities')->restrictOnDelete();
            $table->string('branch_name', 120)->default('Main Branch');
            $table->string('address');
            $table->string('area', 120)->nullable();
            $table->string('phone', 25)->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->time('opens_at')->default('11:00:00');
            $table->time('closes_at')->default('23:59:00');
            $table->decimal('delivery_radius_km', 6, 2)->default(10.00);
            $table->boolean('is_primary')->default(false);
            $table->boolean('is_open')->default(true)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('restaurant_branches');
    }
};
