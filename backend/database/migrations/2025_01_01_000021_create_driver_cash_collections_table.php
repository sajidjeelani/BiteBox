<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('driver_cash_collections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('driver_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('collected_by')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('amount', 12, 2);
            $table->string('payment_method', 50)->default('Cash');
            $table->string('reference', 150)->nullable();
            $table->text('note')->nullable();
            $table->timestamp('collected_at')->useCurrent();
            $table->timestamps();

            $table->index(['driver_id', 'collected_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('driver_cash_collections');
    }
};
