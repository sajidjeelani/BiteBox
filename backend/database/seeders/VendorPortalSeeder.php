<?php

namespace Database\Seeders;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusLog;
use App\Models\Payment;
use App\Models\Restaurant;
use App\Models\RestaurantAd;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class VendorPortalSeeder extends Seeder
{
    public function run(): void
    {
        $defaultHours = [
            'monday' => ['open' => '12:00', 'close' => '23:30', 'closed' => false],
            'tuesday' => ['open' => '12:00', 'close' => '23:30', 'closed' => false],
            'wednesday' => ['open' => '12:00', 'close' => '23:30', 'closed' => false],
            'thursday' => ['open' => '12:00', 'close' => '23:30', 'closed' => false],
            'friday' => ['open' => '14:00', 'close' => '00:30', 'closed' => false],
            'saturday' => ['open' => '12:00', 'close' => '00:30', 'closed' => false],
            'sunday' => ['open' => '12:00', 'close' => '23:30', 'closed' => false],
        ];

        $defaultPayments = [
            'cod_enabled' => true,
            'easypaisa_enabled' => true,
            'easypaisa_account_title' => 'Bunder Road Grill',
            'easypaisa_number' => '03001234567',
            'easypaisa_qr_url' => null,
            'jazzcash_enabled' => true,
            'jazzcash_account_title' => 'Bunder Road Grill',
            'jazzcash_number' => '03017654321',
            'jazzcash_qr_url' => null,
            'bank_enabled' => false,
            'bank_name' => '',
            'bank_account_title' => '',
            'bank_iban' => '',
            'bank_qr_url' => null,
            'payment_instructions' => 'Pay cash to rider on delivery, or scan EasyPaisa/JazzCash QR and share the screenshot.',
        ];

        $restaurants = Restaurant::all();
        foreach ($restaurants as $restaurant) {
            if (! $restaurant->working_hours) {
                $restaurant->working_hours = $defaultHours;
            }
            if (! $restaurant->payment_settings) {
                $restaurant->payment_settings = array_merge($defaultPayments, [
                    'easypaisa_account_title' => $restaurant->name,
                    'jazzcash_account_title' => $restaurant->name,
                ]);
            }
            if (! $restaurant->email) {
                $restaurant->email = $restaurant->owner?->email;
            }
            if (! $restaurant->whatsapp) {
                $restaurant->whatsapp = $restaurant->phone;
            }
            if (! $restaurant->delivery_mode) {
                $restaurant->delivery_mode = 'bitebox_delivery';
            }
            $restaurant->save();
        }

        $restaurant = Restaurant::where('slug', 'bunder-road-grill-bbq')->first() ?? Restaurant::first();
        $customer = User::where('role', 'customer')->first();

        if (! $restaurant || ! $customer) {
            return;
        }

        $branch = $restaurant->primaryBranch ?? $restaurant->branches()->first();
        $menuItems = MenuItem::where('restaurant_id', $restaurant->id)->get();

        if ($menuItems->isEmpty()) {
            return;
        }

        // Idempotent sample ads (1 approved + 1 pending)
        if (RestaurantAd::where('restaurant_id', $restaurant->id)->count() === 0) {
            RestaurantAd::create([
                'restaurant_id' => $restaurant->id,
                'title' => 'Weekend BBQ Family Feast — Free Mint Raita & 4 Naan',
                'subtitle' => 'Order any Family Platter on Friday, Saturday or Sunday and get fresh sides on the house.',
                'badge_text' => 'WEEKEND SPECIAL',
                'cta_text' => 'Order Platter',
                'starts_at' => today()->subDays(2),
                'ends_at' => today()->addDays(25),
                'status' => 'approved',
                'is_active' => true,
                'approved_at' => now()->subDay(),
            ]);

            RestaurantAd::create([
                'restaurant_id' => $restaurant->id,
                'title' => 'Late Night Charcoal Tikka Deal',
                'subtitle' => '2 Chicken Malai Boti skewers + 2 Paratha + Cold Drink at dine-in rates.',
                'badge_text' => 'PENDING APPROVAL',
                'cta_text' => 'Grab Deal',
                'starts_at' => today(),
                'ends_at' => today()->addDays(14),
                'status' => 'pending',
                'is_active' => true,
            ]);
        }

        // Clean up any partial BB-V% demo orders created before an interrupted seed run
        Order::where('order_number', 'like', 'BB-V%')->delete();

        $areas = [
            'Military Road, Sukkur',
            'Bunder Road, Sukkur',
            'Sukkur Township',
            'Barrage Colony, Sukkur',
            'Minara Road, Sukkur',
            'Clock Tower, Sukkur',
            'New Pind, Sukkur',
        ];

        $samplePlan = [
            // Active / Current Orders (Today)
            ['days_ago' => 0, 'status' => 'pending', 'prep' => 25],
            ['days_ago' => 0, 'status' => 'confirmed', 'prep' => 20],
            ['days_ago' => 0, 'status' => 'preparing', 'prep' => 30],
            ['days_ago' => 0, 'status' => 'ready_for_pickup', 'prep' => 15],
            ['days_ago' => 0, 'status' => 'out_for_delivery', 'prep' => 20],
            ['days_ago' => 0, 'status' => 'delivered', 'prep' => 25],
            // This week
            ['days_ago' => 1, 'status' => 'delivered', 'prep' => 25],
            ['days_ago' => 1, 'status' => 'delivered', 'prep' => 20],
            ['days_ago' => 2, 'status' => 'delivered', 'prep' => 30],
            ['days_ago' => 3, 'status' => 'delivered', 'prep' => 25],
            ['days_ago' => 3, 'status' => 'cancelled', 'prep' => null],
            ['days_ago' => 4, 'status' => 'delivered', 'prep' => 20],
            ['days_ago' => 5, 'status' => 'delivered', 'prep' => 35],
            ['days_ago' => 6, 'status' => 'delivered', 'prep' => 25],
            // Past weeks / this month
            ['days_ago' => 8, 'status' => 'delivered', 'prep' => 25],
            ['days_ago' => 9, 'status' => 'delivered', 'prep' => 30],
            ['days_ago' => 11, 'status' => 'delivered', 'prep' => 20],
            ['days_ago' => 13, 'status' => 'delivered', 'prep' => 25],
            ['days_ago' => 15, 'status' => 'delivered', 'prep' => 30],
            ['days_ago' => 18, 'status' => 'delivered', 'prep' => 25],
            ['days_ago' => 21, 'status' => 'delivered', 'prep' => 20],
            ['days_ago' => 24, 'status' => 'delivered', 'prep' => 25],
            ['days_ago' => 27, 'status' => 'delivered', 'prep' => 30],
            // Older months
            ['days_ago' => 38, 'status' => 'delivered', 'prep' => 25],
            ['days_ago' => 45, 'status' => 'delivered', 'prep' => 30],
            ['days_ago' => 65, 'status' => 'delivered', 'prep' => 25],
            ['days_ago' => 95, 'status' => 'delivered', 'prep' => 25],
        ];

        $deliveryFee = (float) ($restaurant->delivery_fee ?? 80);

        foreach ($samplePlan as $index => $spec) {
            $placedAt = Carbon::now()->subDays($spec['days_ago'])->setTime(rand(12, 22), rand(0, 55));
            $status = $spec['status'];
            $isDelivered = $status === 'delivered';
            $isCancelled = $status === 'cancelled';

            $pickedItems = $menuItems->random(min(rand(1, 3), $menuItems->count()));
            $subtotal = 0;
            $lines = [];
            foreach ($pickedItems as $mi) {
                $qty = rand(1, 2);
                $unit = (float) ($mi->discount_price ?? $mi->price);
                $lineTotal = $unit * $qty;
                $subtotal += $lineTotal;
                $lines[] = [
                    'menu_item_id' => $mi->id,
                    'item_name' => $mi->name,
                    'unit_price' => $unit,
                    'quantity' => $qty,
                    'total_price' => $lineTotal,
                ];
            }

            $total = $subtotal + $deliveryFee;
            $orderNumber = 'BB-V' . str_pad((string) (2001 + $index), 4, '0', STR_PAD_LEFT);
            $hasInvoice = $isDelivered && $index % 2 === 0;

            $order = Order::create([
                'order_number' => $orderNumber,
                'customer_id' => $customer->id,
                'restaurant_id' => $restaurant->id,
                'branch_id' => $branch?->id,
                'city_id' => $restaurant->city_id,
                'delivery_recipient_name' => $customer->name,
                'delivery_phone' => $customer->phone ?? '03001234567',
                'delivery_address' => 'Street ' . ($index + 2) . ', ' . $areas[$index % count($areas)],
                'delivery_area' => $areas[$index % count($areas)],
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'delivery_mode' => $restaurant->delivery_mode ?? 'bitebox_delivery',
                'discount_amount' => 0,
                'tax_amount' => 0,
                'total_amount' => $total,
                'payment_method' => 'cod',
                'payment_status' => $isDelivered ? 'collected' : ($isCancelled ? 'refunded' : 'pending'),
                'status' => $status,
                'estimated_prep_minutes' => $spec['prep'],
                'invoice_number' => $hasInvoice ? 'INV-' . $orderNumber : null,
                'invoiced_at' => $hasInvoice ? $placedAt->copy()->addMinutes(40) : null,
                'invoice_sent_at' => $hasInvoice ? $placedAt->copy()->addMinutes(42) : null,
                'cancellation_reason' => $isCancelled ? 'Customer requested cancellation.' : null,
                'placed_at' => $placedAt,
                'delivered_at' => $isDelivered ? $placedAt->copy()->addMinutes(38) : null,
                'cancelled_at' => $isCancelled ? $placedAt->copy()->addMinutes(8) : null,
                'created_at' => $placedAt,
                'updated_at' => $placedAt,
            ]);

            foreach ($lines as $line) {
                OrderItem::create(array_merge($line, ['order_id' => $order->id]));
            }

            OrderStatusLog::create([
                'order_id' => $order->id,
                'status' => $status,
                'changed_by' => $restaurant->owner_id,
                'note' => 'Order status updated to ' . (Order::STATUS_LABELS[$status] ?? $status),
                'created_at' => $placedAt,
            ]);

            Payment::create([
                'order_id' => $order->id,
                'user_id' => $customer->id,
                'payment_method' => 'cod',
                'status' => $isDelivered ? 'collected' : ($isCancelled ? 'refunded' : 'pending'),
                'amount' => $total,
                'currency_code' => 'PKR',
                'collected_at' => $isDelivered ? $placedAt->copy()->addMinutes(38) : null,
            ]);
        }
    }
}
