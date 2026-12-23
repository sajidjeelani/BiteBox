<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('restaurants', function (Blueprint $table) {
            if (! Schema::hasColumn('restaurants', 'email')) {
                $table->string('email')->nullable()->after('phone');
            }
            if (! Schema::hasColumn('restaurants', 'whatsapp')) {
                $table->string('whatsapp', 30)->nullable()->after('email');
            }
            if (! Schema::hasColumn('restaurants', 'website')) {
                $table->string('website')->nullable()->after('whatsapp');
            }
            if (! Schema::hasColumn('restaurants', 'delivery_mode')) {
                $table->enum('delivery_mode', ['bitebox_delivery', 'own_delivery', 'both'])
                    ->default('bitebox_delivery')
                    ->after('delivery_fee');
            }
            if (! Schema::hasColumn('restaurants', 'own_delivery_fee')) {
                $table->decimal('own_delivery_fee', 10, 2)->nullable()->after('delivery_mode');
            }
            if (! Schema::hasColumn('restaurants', 'avg_prep_minutes')) {
                $table->unsignedSmallInteger('avg_prep_minutes')->default(25)->after('estimated_delivery_minutes');
            }
            if (! Schema::hasColumn('restaurants', 'working_hours')) {
                $table->json('working_hours')->nullable()->after('is_open');
            }
            if (! Schema::hasColumn('restaurants', 'payment_settings')) {
                $table->json('payment_settings')->nullable()->after('working_hours');
            }
        });

        Schema::table('menu_items', function (Blueprint $table) {
            if (! Schema::hasColumn('menu_items', 'is_blocked')) {
                $table->boolean('is_blocked')->default(false)->after('is_available');
            }
        });

        Schema::table('orders', function (Blueprint $table) {
            if (! Schema::hasColumn('orders', 'delivery_mode')) {
                $table->string('delivery_mode', 30)->default('bitebox_delivery')->after('delivery_fee');
            }
            if (! Schema::hasColumn('orders', 'estimated_prep_minutes')) {
                $table->unsignedSmallInteger('estimated_prep_minutes')->nullable()->after('status');
            }
            if (! Schema::hasColumn('orders', 'invoice_number')) {
                $table->string('invoice_number', 60)->nullable()->unique()->after('customer_notes');
            }
            if (! Schema::hasColumn('orders', 'invoice_notes')) {
                $table->text('invoice_notes')->nullable()->after('invoice_number');
            }
            if (! Schema::hasColumn('orders', 'invoiced_at')) {
                $table->timestamp('invoiced_at')->nullable()->after('invoice_notes');
            }
            if (! Schema::hasColumn('orders', 'invoice_sent_at')) {
                $table->timestamp('invoice_sent_at')->nullable()->after('invoiced_at');
            }
        });

        if (! Schema::hasTable('restaurant_ads')) {
            Schema::create('restaurant_ads', function (Blueprint $table) {
                $table->id();
                $table->foreignId('restaurant_id')->constrained('restaurants')->cascadeOnDelete();
                $table->string('title', 160);
                $table->string('subtitle', 255)->nullable();
                $table->string('badge_text', 60)->nullable();
                $table->string('cta_text', 60)->nullable();
                $table->string('image_url')->nullable();
                $table->date('starts_at')->nullable();
                $table->date('ends_at')->nullable();
                $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
                $table->text('admin_note')->nullable();
                $table->boolean('is_active')->default(true);
                $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('approved_at')->nullable();
                $table->timestamps();

                $table->index(['restaurant_id', 'status', 'is_active']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('restaurant_ads');

        Schema::table('orders', function (Blueprint $table) {
            foreach (['invoice_sent_at', 'invoiced_at', 'invoice_notes', 'invoice_number', 'estimated_prep_minutes', 'delivery_mode'] as $col) {
                if (Schema::hasColumn('orders', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::table('menu_items', function (Blueprint $table) {
            if (Schema::hasColumn('menu_items', 'is_blocked')) {
                $table->dropColumn('is_blocked');
            }
        });

        Schema::table('restaurants', function (Blueprint $table) {
            foreach (['payment_settings', 'working_hours', 'avg_prep_minutes', 'own_delivery_fee', 'delivery_mode', 'website', 'whatsapp', 'email'] as $col) {
                if (Schema::hasColumn('restaurants', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
