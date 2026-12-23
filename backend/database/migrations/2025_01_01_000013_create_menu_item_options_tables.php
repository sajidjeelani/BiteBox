<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menu_item_option_groups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('menu_item_id')->constrained('menu_items')->cascadeOnDelete();
            $table->string('name', 120); // e.g., Size, Flavour, Choose your Crust, Add-ons
            $table->enum('selection_type', ['single', 'multiple'])->default('single');
            $table->boolean('is_required')->default(false);
            $table->unsignedTinyInteger('min_selections')->default(0);
            $table->unsignedTinyInteger('max_selections')->default(1);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('menu_item_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('option_group_id')->constrained('menu_item_option_groups')->cascadeOnDelete();
            $table->string('name', 120); // e.g., All Cheese, Thin Crust, Extra Cheese
            $table->decimal('price_delta', 10, 2)->default(0.00); // 0 = Free
            $table->boolean('is_popular')->default(false);
            $table->boolean('is_available')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->json('selected_options')->nullable()->after('special_instructions');
            $table->string('unavailable_action', 40)->default('remove_item')->after('selected_options');
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropColumn(['selected_options', 'unavailable_action']);
        });

        Schema::dropIfExists('menu_item_options');
        Schema::dropIfExists('menu_item_option_groups');
    }
};
