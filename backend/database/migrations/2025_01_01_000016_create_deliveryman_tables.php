<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('driver_profiles')) {
            Schema::create('driver_profiles', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
                $table->string('full_name', 150);
                $table->string('father_name', 150)->nullable();
                $table->string('cnic_number', 40)->nullable();
                $table->string('licence_number', 60)->nullable();
                $table->string('vehicle_type', 40)->default('bike');
                $table->string('vehicle_number', 60)->nullable();
                $table->string('address', 300)->nullable();
                $table->string('emergency_contact_name', 120)->nullable();
                $table->string('emergency_contact_phone', 40)->nullable();
                $table->string('nic_front_path', 300)->nullable();
                $table->string('nic_back_path', 300)->nullable();
                $table->string('licence_path', 300)->nullable();
                $table->string('live_photo_path', 300)->nullable();
                $table->timestamp('approved_at')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('driver_join_requests')) {
            Schema::create('driver_join_requests', function (Blueprint $table) {
                $table->id();
                $table->string('full_name', 150);
                $table->string('father_name', 150)->nullable();
                $table->string('email', 160);
                $table->string('phone', 40);
                $table->string('password_hash', 255);
                $table->foreignId('city_id')->nullable()->constrained('cities')->nullOnDelete();
                $table->string('address', 300)->nullable();
                $table->string('cnic_number', 40);
                $table->string('licence_number', 60);
                $table->string('vehicle_type', 40)->default('bike');
                $table->string('vehicle_number', 60)->nullable();
                $table->string('emergency_contact_name', 120)->nullable();
                $table->string('emergency_contact_phone', 40)->nullable();
                $table->string('nic_front_path', 300);
                $table->string('nic_back_path', 300);
                $table->string('licence_path', 300);
                $table->string('live_photo_path', 300);
                $table->string('status', 20)->default('pending'); // pending | approved | rejected
                $table->text('admin_note')->nullable();
                $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('reviewed_at')->nullable();
                $table->foreignId('created_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('driver_reviews')) {
            Schema::create('driver_reviews', function (Blueprint $table) {
                $table->id();
                $table->foreignId('driver_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('customer_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
                $table->unsignedTinyInteger('rating');
                $table->text('comment')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('driver_reviews');
        Schema::dropIfExists('driver_join_requests');
        Schema::dropIfExists('driver_profiles');
    }
};
