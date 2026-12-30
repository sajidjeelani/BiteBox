<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (! Schema::hasColumn('users', 'referral_code')) {
                    $table->string('referral_code', 24)->nullable()->unique()->after('email');
                }
                if (! Schema::hasColumn('users', 'referred_by_user_id')) {
                    $table->foreignId('referred_by_user_id')->nullable()->after('referral_code')->constrained('users')->nullOnDelete();
                }
            });
        }

        if (Schema::hasTable('restaurants')) {
            Schema::table('restaurants', function (Blueprint $table) {
                if (! Schema::hasColumn('restaurants', 'referral_code')) {
                    $table->string('referral_code', 24)->nullable()->unique()->after('slug');
                }
                if (! Schema::hasColumn('restaurants', 'referred_by_restaurant_id')) {
                    $table->foreignId('referred_by_restaurant_id')->nullable()->after('referral_code')->constrained('restaurants')->nullOnDelete();
                }
            });
        }

        if (Schema::hasTable('driver_profiles')) {
            Schema::table('driver_profiles', function (Blueprint $table) {
                if (! Schema::hasColumn('driver_profiles', 'subscription_ends_at')) {
                    $table->date('subscription_ends_at')->nullable()->after('package_assigned_at');
                }
            });
        }

        if (! Schema::hasTable('referral_settings')) {
            Schema::create('referral_settings', function (Blueprint $table) {
                $table->id();
                $table->boolean('is_enabled')->default(true);
                $table->boolean('customer_enabled')->default(true);
                $table->boolean('restaurant_enabled')->default(true);
                $table->boolean('rider_enabled')->default(true);
                $table->decimal('customer_reward_percent', 5, 2)->default(20.00);
                $table->unsignedInteger('restaurant_reward_days')->default(7);
                $table->unsignedInteger('rider_reward_days')->default(7);
                $table->unsignedInteger('max_rewards_per_month')->default(5);
                $table->text('terms_and_conditions')->nullable();
                $table->timestamps();
            });

            DB::table('referral_settings')->insert([
                'is_enabled' => true,
                'customer_enabled' => true,
                'restaurant_enabled' => true,
                'rider_enabled' => true,
                'customer_reward_percent' => 20.00,
                'restaurant_reward_days' => 7,
                'rider_reward_days' => 7,
                'max_rewards_per_month' => 5,
                'terms_and_conditions' => "BiteBox reserves the right to suspend or permanently block customer, restaurant, or rider accounts involved in fraudulent activity or referral program misuse. Subject to applicable terms, laws, and refund obligations, misuse may also result in cancellation of referral rewards and active subscriptions. Self-referrals, duplicate accounts, fake orders, and status manipulation are strictly prohibited. All enforcement actions are controlled by Super Admin and recorded in the audit log.",
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        if (! Schema::hasTable('referrals')) {
            Schema::create('referrals', function (Blueprint $table) {
                $table->id();
                $table->enum('referral_type', ['customer', 'restaurant', 'rider'])->index();
                $table->string('referral_code_used', 24)->index();
                $table->foreignId('referrer_user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('referrer_restaurant_id')->nullable()->constrained('restaurants')->nullOnDelete();
                $table->foreignId('referred_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('referred_restaurant_id')->nullable()->constrained('restaurants')->nullOnDelete();
                $table->foreignId('qualifying_order_id')->nullable()->constrained('orders')->nullOnDelete();
                $table->enum('status', ['pending', 'qualified', 'rewarded', 'rejected', 'suspicious', 'revoked'])->default('pending')->index();
                $table->enum('reward_type', ['discount_percent', 'subscription_days']);
                $table->decimal('reward_value', 8, 2);
                $table->enum('reward_status', ['pending', 'available', 'used', 'revoked'])->default('pending')->index();
                $table->foreignId('reward_applied_order_id')->nullable()->constrained('orders')->nullOnDelete();
                $table->timestamp('reward_granted_at')->nullable();
                $table->timestamp('reward_used_at')->nullable();
                $table->json('fraud_flags')->nullable();
                $table->text('admin_note')->nullable();
                $table->timestamps();
                $table->unique(['referral_type', 'referred_user_id'], 'referrals_type_referred_user_unique');
                $table->unique(['referral_type', 'referred_restaurant_id'], 'referrals_type_referred_rest_unique');
            });
        }

        if (! Schema::hasTable('referral_audit_logs')) {
            Schema::create('referral_audit_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('referral_id')->nullable()->constrained('referrals')->nullOnDelete();
                $table->foreignId('actor_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('action', 60)->index();
                $table->json('details')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->timestamps();
            });
        }

        // Backfill referral codes for existing users & restaurants safely
        DB::table('users')->whereNull('referral_code')->orderBy('id')->chunkById(100, function ($users) {
            foreach ($users as $u) {
                $prefix = match ($u->role) {
                    'rider' => 'RDR',
                    'vendor' => 'RST',
                    'admin' => 'ADM',
                    default => 'CST',
                };
                do {
                    $code = $prefix . strtoupper(Str::random(6));
                } while (DB::table('users')->where('referral_code', $code)->exists());

                DB::table('users')->where('id', $u->id)->update(['referral_code' => $code]);
            }
        });

        DB::table('restaurants')->whereNull('referral_code')->orderBy('id')->chunkById(100, function ($restaurants) {
            foreach ($restaurants as $r) {
                do {
                    $code = 'BIZ' . strtoupper(Str::random(6));
                } while (DB::table('restaurants')->where('referral_code', $code)->exists());

                DB::table('restaurants')->where('id', $r->id)->update(['referral_code' => $code]);
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('referral_audit_logs');
        Schema::dropIfExists('referrals');
        Schema::dropIfExists('referral_settings');

        if (Schema::hasTable('driver_profiles') && Schema::hasColumn('driver_profiles', 'subscription_ends_at')) {
            Schema::table('driver_profiles', fn (Blueprint $t) => $t->dropColumn('subscription_ends_at'));
        }
        if (Schema::hasTable('restaurants')) {
            Schema::table('restaurants', function (Blueprint $table) {
                if (Schema::hasColumn('restaurants', 'referred_by_restaurant_id')) {
                    $table->dropConstrainedForeignId('referred_by_restaurant_id');
                }
                if (Schema::hasColumn('restaurants', 'referral_code')) {
                    $table->dropColumn('referral_code');
                }
            });
        }
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (Schema::hasColumn('users', 'referred_by_user_id')) {
                    $table->dropConstrainedForeignId('referred_by_user_id');
                }
                if (Schema::hasColumn('users', 'referral_code')) {
                    $table->dropColumn('referral_code');
                }
            });
        }
    }
};
