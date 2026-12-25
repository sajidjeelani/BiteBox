<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('driver_join_requests', function (Blueprint $table) {
            if (! Schema::hasColumn('driver_join_requests', 'bike_document_path')) {
                $table->string('bike_document_path')->nullable()->after('licence_path');
            }
            if (! Schema::hasColumn('driver_join_requests', 'plate_photo_path')) {
                $table->string('plate_photo_path')->nullable()->after('bike_document_path');
            }
        });

        Schema::table('driver_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('driver_profiles', 'bike_document_path')) {
                $table->string('bike_document_path')->nullable()->after('licence_path');
            }
            if (! Schema::hasColumn('driver_profiles', 'plate_photo_path')) {
                $table->string('plate_photo_path')->nullable()->after('bike_document_path');
            }
        });

        if (! Schema::hasTable('driver_profile_change_requests')) {
            Schema::create('driver_profile_change_requests', function (Blueprint $table) {
                $table->id();
                $table->foreignId('driver_id')->constrained('users')->cascadeOnDelete();
                $table->string('field_name', 80); // e.g. phone, vehicle_number, documents, address, other
                $table->text('current_value')->nullable();
                $table->text('requested_value');
                $table->text('reason')->nullable();
                $table->string('status', 20)->default('pending')->index(); // pending | approved | rejected
                $table->text('admin_note')->nullable();
                $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('reviewed_at')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('driver_profile_change_requests');

        Schema::table('driver_profiles', function (Blueprint $table) {
            $table->dropColumn(['bike_document_path', 'plate_photo_path']);
        });

        Schema::table('driver_join_requests', function (Blueprint $table) {
            $table->dropColumn(['bike_document_path', 'plate_photo_path']);
        });
    }
};
