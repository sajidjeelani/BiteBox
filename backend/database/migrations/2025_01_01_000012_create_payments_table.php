<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->enum('payment_method', ['cod', 'easypaisa', 'jazzcash', 'card'])->default('cod')->index();
            $table->enum('status', ['pending', 'collected', 'settled', 'refunded'])->default('pending')->index();
            $table->decimal('amount', 10, 2);
            $table->string('currency_code', 3)->default('PKR');
            $table->string('transaction_reference', 120)->nullable()->unique();
            $table->foreignId('collected_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('collected_at')->nullable();
            $table->timestamp('settled_at')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
    }
};
