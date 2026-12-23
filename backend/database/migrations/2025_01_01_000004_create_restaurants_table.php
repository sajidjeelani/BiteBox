<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('restaurants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('city_id')->constrained('cities')->restrictOnDelete();
            $table->string('name', 150);
            $table->string('slug', 160)->unique();
            $table->text('description')->nullable();
            $table->string('cuisine_type', 100)->nullable();
            $table->string('phone', 25)->nullable();
            $table->string('food_authority_license_no', 100)->nullable();
            $table->string('logo_url')->nullable();
            $table->string('banner_url')->nullable();
            $table->decimal('commission_rate', 5, 2)->default(0.00);
            $table->boolean('is_zero_commission')->default(true)->index();
            $table->decimal('min_order_amount', 10, 2)->default(300.00);
            $table->decimal('delivery_fee', 10, 2)->nullable();
            $table->unsignedSmallInteger('estimated_delivery_minutes')->default(35);
            $table->decimal('rating', 3, 2)->default(0.00);
            $table->unsignedInteger('total_reviews')->default(0);
            $table->boolean('is_featured')->default(false)->index();
            $table->boolean('is_open')->default(true)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('restaurants');
    }
};
