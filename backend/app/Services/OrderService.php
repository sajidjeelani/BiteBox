<?php

namespace App\Services;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusLog;
use App\Models\Payment;
use App\Models\Restaurant;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public function placeCodOrder(User $customer, array $data): Order
    {
        $createdOrder = DB::transaction(function () use ($customer, $data) {
            $restaurant = Restaurant::with(['city', 'primaryBranch', 'package'])
                ->where('id', $data['restaurant_id'])
                ->where('is_active', true)
                ->firstOrFail();

            if (! $restaurant->is_open) {
                throw ValidationException::withMessages([
                    'restaurant_id' => ['This restaurant is currently closed and not accepting orders.'],
                ]);
            }

            if (! $restaurant->hasActiveSubscription()) {
                throw ValidationException::withMessages([
                    'restaurant_id' => ["{$restaurant->name}'s subscription is currently expired or suspended and cannot accept new orders."],
                ]);
            }

            if ($restaurant->package && $restaurant->package->max_orders !== null) {
                $monthlyOrders = Order::where('restaurant_id', $restaurant->id)
                    ->whereYear('created_at', now()->year)
                    ->whereMonth('created_at', now()->month)
                    ->where('status', '!=', 'cancelled')
                    ->count();
                if ($monthlyOrders >= (int) $restaurant->package->max_orders) {
                    throw ValidationException::withMessages([
                        'restaurant_id' => [
                            "{$restaurant->name} has reached its monthly order limit ({$restaurant->package->max_orders} orders on the {$restaurant->package->name} plan).",
                        ],
                    ]);
                }
            }

            $addressSnapshot = $this->resolveAddress($customer, $restaurant->city_id, $data);

            $subtotal = 0.0;
            $itemDiscountSavings = 0.0;
            $preparedItems = [];
            $promoService = app(PromotionService::class);

            foreach ($data['items'] as $entry) {
                $menuItem = MenuItem::with(['optionGroups.options'])
                    ->where('id', $entry['menu_item_id'])
                    ->where('restaurant_id', $restaurant->id)
                    ->where('is_available', true)
                    ->first();

                if (! $menuItem) {
                    throw ValidationException::withMessages([
                        'items' => ['One or more selected menu items are unavailable or do not belong to this restaurant.'],
                    ]);
                }

                $selectedIds = array_map('intval', $entry['selected_option_ids'] ?? []);
                $selectedSnapshots = [];
                $optionsDelta = 0.0;

                foreach ($menuItem->optionGroups as $group) {
                    $validOptions = $group->options->where('is_available', true);
                    $chosen = $validOptions->whereIn('id', $selectedIds);

                    if ($group->is_required && $chosen->count() < max(1, (int) $group->min_selections)) {
                        throw ValidationException::withMessages([
                            'items' => ["Please select an option for \"{$group->name}\" on {$menuItem->name}."],
                        ]);
                    }

                    foreach ($chosen as $opt) {
                        $delta = (float) $opt->price_delta;
                        $optionsDelta += $delta;
                        $selectedSnapshots[] = [
                            'option_id' => $opt->id,
                            'group_name' => $group->name,
                            'name' => $opt->name,
                            'price_delta' => $delta,
                        ];
                    }
                }

                $qty = (int) $entry['quantity'];
                $pricing = $promoService->computeItemPrice($menuItem);
                $baseOriginal = $pricing['original_price'];
                $itemDiscountSavings += $pricing['savings'] * $qty;
                $unitPrice = round($baseOriginal + $optionsDelta, 2);
                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal += $lineTotal;

                $preparedItems[] = [
                    'menu_item_id' => $menuItem->id,
                    'item_name' => $menuItem->name,
                    'unit_price' => $unitPrice,
                    'quantity' => $qty,
                    'total_price' => $lineTotal,
                    'special_instructions' => $entry['special_instructions'] ?? null,
                    'selected_options' => $selectedSnapshots,
                    'unavailable_action' => $entry['unavailable_action'] ?? 'remove_item',
                ];
            }

            if ($subtotal < (float) $restaurant->min_order_amount) {
                throw ValidationException::withMessages([
                    'items' => [
                        'Minimum order amount for ' . $restaurant->name . ' is PKR ' . number_format((float) $restaurant->min_order_amount, 0) . '.',
                    ],
                ]);
            }

            $deliveryFee = (float) ($restaurant->delivery_fee ?? $restaurant->city?->default_delivery_fee ?? 80.00);
            $promo = $promoService->evaluateBestPromotion(
                customer: $customer,
                restaurant: $restaurant,
                originalSubtotal: round($subtotal, 2),
                itemDiscountSavings: round($itemDiscountSavings, 2),
                deliveryFee: $deliveryFee,
                couponCode: $data['coupon_code'] ?? null,
                distanceKm: isset($data['distance_km']) ? (float) $data['distance_km'] : null,
                deliveryZone: $addressSnapshot['area'] ?? null,
                lockCoupon: true
            );

            $discountAmount = (float) $promo['discount_amount'];
            $deliveryDiscount = (float) $promo['delivery_discount_amount'];
            $effectiveDeliveryFee = max(0, round($deliveryFee - $deliveryDiscount, 2));
            $taxAmount = 0.00;
            $totalAmount = max(0, round($subtotal + $effectiveDeliveryFee - $discountAmount + $taxAmount, 2));

            $orderNumber = $this->generateOrderNumber();

            $order = Order::create([
                'order_number' => $orderNumber,
                'customer_id' => $customer->id,
                'restaurant_id' => $restaurant->id,
                'branch_id' => $restaurant->primaryBranch?->id,
                'city_id' => $restaurant->city_id,
                'address_id' => $addressSnapshot['address_id'],
                'delivery_recipient_name' => $addressSnapshot['recipient_name'],
                'delivery_phone' => $addressSnapshot['phone'],
                'delivery_address' => $addressSnapshot['street_address'],
                'delivery_area' => $addressSnapshot['area'],
                'delivery_landmark' => $addressSnapshot['landmark'],
                'delivery_latitude' => $addressSnapshot['latitude'],
                'delivery_longitude' => $addressSnapshot['longitude'],
                'subtotal' => $subtotal,
                'delivery_fee' => $effectiveDeliveryFee,
                'delivery_mode' => $restaurant->delivery_mode ?? 'bitebox_delivery',
                'discount_amount' => $discountAmount,
                'applied_coupon_id' => $promo['coupon']?->id,
                'applied_coupon_code' => $promo['coupon']?->code,
                'applied_free_delivery_offer_id' => $promo['free_delivery_offer']?->id,
                'applied_promotion_type' => $promo['applied_promotion_type'],
                'platform_discount_amount' => $promo['platform_discount_amount'],
                'restaurant_discount_amount' => $promo['restaurant_discount_amount'],
                'delivery_discount_amount' => $deliveryDiscount,
                'delivery_cost_covered_by' => $promo['delivery_cost_covered_by'],
                'tax_amount' => $taxAmount,
                'total_amount' => $totalAmount,
                'payment_method' => $data['payment_method'] ?? 'cod',
                'payment_status' => 'pending',
                'status' => 'pending',
                'customer_notes' => $data['customer_notes'] ?? null,
                'placed_at' => now(),
            ]);

            if ($promo['coupon']) {
                \App\Models\CouponUsage::create([
                    'coupon_id' => $promo['coupon']->id,
                    'user_id' => $customer->id,
                    'order_id' => $order->id,
                    'restaurant_id' => $restaurant->id,
                    'discount_amount' => $discountAmount + $deliveryDiscount,
                    'delivery_discount_amount' => $deliveryDiscount,
                    'funding_source' => $promo['coupon']->funding_source,
                    'status' => 'applied',
                ]);
                $promo['coupon']->increment('used_count');
            }
            if ($promo['free_delivery_offer']) {
                $promo['free_delivery_offer']->increment('used_count');
            }
            if (! empty($promo['referral_reward'])) {
                $lockedRef = \App\Models\Referral::where('id', $promo['referral_reward']->id)
                    ->where('reward_status', 'available')
                    ->lockForUpdate()
                    ->first();
                if ($lockedRef) {
                    $lockedRef->update([
                        'reward_status' => 'used',
                        'reward_applied_order_id' => $order->id,
                        'reward_used_at' => now(),
                    ]);
                    app(ReferralService::class)->log($lockedRef->id, $customer->id, 'reward_used', [
                        'order_id' => $order->id,
                        'order_number' => $order->order_number,
                        'discount_amount' => $discountAmount,
                    ]);
                }
            }

            foreach ($preparedItems as $itemData) {
                OrderItem::create(array_merge($itemData, [
                    'order_id' => $order->id,
                ]));
            }

            $method = $data['payment_method'] ?? 'cod';
            $isDirect = $method !== 'cod';
            $targetLabel = ! empty($data['payment_target']) ? ucfirst($data['payment_target']) : 'Account';
            $logNote = $isDirect
                ? "Order placed via Direct Payment ({$method} to {$targetLabel})."
                : 'Order placed via Cash on Delivery (COD).';

            OrderStatusLog::create([
                'order_id' => $order->id,
                'status' => 'pending',
                'changed_by' => $customer->id,
                'note' => $logNote,
                'created_at' => now(),
            ]);

            Payment::create([
                'order_id' => $order->id,
                'user_id' => $customer->id,
                'payment_method' => $method,
                'status' => 'pending',
                'amount' => $totalAmount,
                'currency_code' => $restaurant->city?->currency_code ?? 'PKR',
                'transaction_reference' => ($data['payment_reference'] ?? null)
                    ?: (($isDirect ? 'DIR-' : 'COD-') . $orderNumber),
                'metadata' => [
                    'source' => 'customer_web_app',
                    'is_direct_payment' => $isDirect,
                    'payment_target' => $data['payment_target'] ?? null,
                    'payment_target_driver_id' => $data['payment_target_driver_id'] ?? null,
                ],
            ]);

            return $order->load([
                'restaurant.primaryBranch',
                'branch',
                'rider:id,name,current_latitude,current_longitude,location_updated_at',
                'city',
                'items',
                'statusLogs',
                'payment',
            ]);
        });

        // M1: Send email notification AFTER the database transaction commits
        \App\Services\OrderEmailService::notifyOrderEvent($createdOrder, 'new_order');

        return $createdOrder;
    }

    public function getCustomerOrders(User $customer, ?string $scope = null): Collection
    {
        $query = Order::query()
            ->with([
                'restaurant.primaryBranch',
                'branch',
                'rider:id,name,current_latitude,current_longitude,location_updated_at',
                'city',
                'items',
                'statusLogs',
                'payment',
                'feedback',
            ])
            ->where('customer_id', $customer->id)
            ->orderByDesc('placed_at');

        if ($scope === 'active') {
            $query->active();
        } elseif ($scope === 'history') {
            $query->completed();
        }

        return $query->get();
    }

    public function getCustomerOrderDetail(User $customer, string $identifier): Order
    {
        $query = Order::query()
            ->with([
                'restaurant.primaryBranch',
                'branch',
                'rider:id,name,current_latitude,current_longitude,location_updated_at',
                'city',
                'items',
                'statusLogs',
                'payment',
                'feedback',
            ])
            ->where('customer_id', $customer->id);

        if (is_numeric($identifier)) {
            return $query->where('id', (int) $identifier)->firstOrFail();
        }

        return $query->where('order_number', $identifier)->firstOrFail();
    }

    public function getCustomerPayments(User $customer): Collection
    {
        return Payment::query()
            ->with(['order.restaurant'])
            ->where('user_id', $customer->id)
            ->orderByDesc('created_at')
            ->get();
    }

    protected function resolveAddress(User $customer, int $cityId, array $data): array
    {
        if (! empty($data['address_id'])) {
            $address = UserAddress::where('id', $data['address_id'])
                ->where('user_id', $customer->id)
                ->first();

            if (! $address) {
                throw ValidationException::withMessages([
                    'address_id' => ['Selected delivery address was not found.'],
                ]);
            }

            return [
                'address_id' => $address->id,
                'recipient_name' => $address->recipient_name ?? $customer->name,
                'phone' => $address->phone ?? $customer->phone ?? '',
                'street_address' => $address->street_address,
                'area' => $address->area,
                'landmark' => $address->landmark,
                'latitude' => $address->latitude,
                'longitude' => $address->longitude,
            ];
        }

        $newAddress = $data['new_address'] ?? null;
        if (! $newAddress || empty($newAddress['street_address']) || empty($newAddress['phone'])) {
            throw ValidationException::withMessages([
                'address_id' => ['Please select a saved address or provide a new delivery address with phone number.'],
            ]);
        }

        $savedAddress = null;
        if (! empty($newAddress['save_address'])) {
            $savedAddress = UserAddress::create([
                'user_id' => $customer->id,
                'city_id' => $cityId,
                'label' => $newAddress['label'] ?? 'Home',
                'recipient_name' => $newAddress['recipient_name'] ?? $customer->name,
                'phone' => $newAddress['phone'],
                'street_address' => $newAddress['street_address'],
                'area' => $newAddress['area'] ?? null,
                'landmark' => $newAddress['landmark'] ?? null,
                'latitude' => $newAddress['latitude'] ?? null,
                'longitude' => $newAddress['longitude'] ?? null,
                'is_default' => ! $customer->addresses()->exists(),
            ]);
        }

        return [
            'address_id' => $savedAddress?->id,
            'recipient_name' => $newAddress['recipient_name'] ?? $customer->name,
            'phone' => $newAddress['phone'],
            'street_address' => $newAddress['street_address'],
            'area' => $newAddress['area'] ?? null,
            'landmark' => $newAddress['landmark'] ?? null,
            'latitude' => $newAddress['latitude'] ?? null,
            'longitude' => $newAddress['longitude'] ?? null,
        ];
    }

    protected function generateOrderNumber(): string
    {
        $lastId = (int) (Order::max('id') ?? 0);
        return 'BB-' . (10001 + $lastId);
    }
}
