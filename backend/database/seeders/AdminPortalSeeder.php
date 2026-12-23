<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminPortalSeeder extends Seeder
{
    public function run(): void
    {
        $city = City::where('slug', 'sukkur')->first() ?? City::first();

        // Ensure default super admin flag on main admin account
        $admin = User::where('email', 'admin@bitebox.pk')->first();
        if ($admin) {
            $admin->update([
                'role' => 'admin',
                'is_super_admin' => true,
                'permissions' => User::ADMIN_PERMISSIONS,
                'is_active' => true,
            ]);
        }

        // Global order accepting status defaults
        if (SystemSetting::where('key', 'orders_accepting_enabled')->doesntExist()) {
            SystemSetting::setValue('orders_accepting_enabled', true);
        }
        if (SystemSetting::where('key', 'orders_close_reason')->doesntExist()) {
            SystemSetting::setValue('orders_close_reason', '');
        }

        // Mark demo customer phone as verified with good client score
        $customer = User::where('email', 'customer@bitebox.pk')->first();
        if ($customer) {
            $customer->update([
                'client_score' => 4.80,
                'phone_verified_at' => $customer->phone_verified_at ?? now()->subDays(10),
                'email_verified_at' => $customer->email_verified_at ?? now()->subDays(10),
            ]);
        }

        // Seed 3 demo riders / drivers (online in Sukkur)
        $driversData = [
            ['name' => 'Bilal Ahmed', 'email' => 'bilal.rider@bitebox.pk', 'phone' => '03011112233', 'is_online' => true],
            ['name' => 'Usman Shah', 'email' => 'usman.rider@bitebox.pk', 'phone' => '03022223344', 'is_online' => true],
            ['name' => 'Faisal Memon', 'email' => 'faisal.rider@bitebox.pk', 'phone' => '03033334455', 'is_online' => true],
            ['name' => 'Imran Soomro', 'email' => 'imran.rider@bitebox.pk', 'phone' => '03044445566', 'is_online' => false],
        ];

        $onlineDrivers = [];
        foreach ($driversData as $d) {
            $rider = User::firstOrCreate(
                ['email' => $d['email']],
                [
                    'name' => $d['name'],
                    'phone' => $d['phone'],
                    'role' => 'rider',
                    'city_id' => $city?->id,
                    'is_active' => true,
                    'is_online' => $d['is_online'],
                    'password' => Hash::make('Password123!'),
                ]
            );
            $rider->update(['is_online' => $d['is_online']]);
            if ($d['is_online']) {
                $onlineDrivers[] = $rider;
            }
        }

        // Seed subscription plans on existing restaurants
        $plans = ['pro', 'starter', 'free', 'pro', 'starter'];
        foreach (Restaurant::all() as $idx => $r) {
            if (! $r->subscription_plan || $r->subscription_plan === 'free') {
                $plan = $plans[$idx % count($plans)];
                $r->update([
                    'subscription_plan' => $plan,
                    'subscription_status' => 'active',
                    'subscription_ends_at' => $plan !== 'free' ? today()->addDays(20 + $idx * 7) : null,
                ]);
            }
        }

        // Assign online riders & pickup times to recent demo orders
        if (! empty($onlineDrivers)) {
            $todayOrders = Order::latest('placed_at')->limit(8)->get();
            foreach ($todayOrders as $i => $order) {
                $updates = [];
                if (! $order->rider_id && ! in_array($order->status, ['pending', 'cancelled'], true)) {
                    $updates['rider_id'] = $onlineDrivers[$i % count($onlineDrivers)]->id;
                }
                if (! $order->pickup_time && $order->placed_at) {
                    $updates['pickup_time'] = $order->placed_at->copy()->addMinutes(20);
                }
                if (! empty($updates)) {
                    $order->update($updates);
                }
            }
        }
    }
}
