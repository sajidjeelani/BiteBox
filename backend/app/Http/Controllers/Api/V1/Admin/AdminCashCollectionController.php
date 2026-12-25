<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\DriverCashCollection;
use App\Models\Order;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminCashCollectionController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $search = trim((string) $request->query('search', ''));

        $drivers = User::where('role', 'rider')
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'phone', 'is_online'])
            ->map(function (User $driver) {
                $totalCod = (float) Order::where('rider_id', $driver->id)
                    ->where('status', 'delivered')
                    ->where('payment_method', 'cod')
                    ->where('payment_status', 'collected')
                    ->selectRaw('COALESCE(SUM(CASE WHEN total_amount > COALESCE(delivery_fee, 0) THEN total_amount - COALESCE(delivery_fee, 0) ELSE 0 END), 0) as net_cod')
                    ->value('net_cod');

                $handedOver = (float) DriverCashCollection::where('driver_id', $driver->id)->sum('amount');
                $cashInHand = max(0.0, round($totalCod - $handedOver, 2));

                return [
                    'id' => $driver->id,
                    'name' => $driver->name,
                    'email' => $driver->email,
                    'phone' => $driver->phone,
                    'is_online' => (bool) $driver->is_online,
                    'total_cod_collected' => round($totalCod, 2),
                    'total_handed_over' => round($handedOver, 2),
                    'cash_in_hand' => $cashInHand,
                ];
            })
            ->values();

        $query = DriverCashCollection::with([
            'driver:id,name,email,phone',
            'collector:id,name,email',
        ])->latest('collected_at')->latest('id');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('reference', 'like', "%{$search}%")
                    ->orWhere('payment_method', 'like', "%{$search}%")
                    ->orWhereHas('driver', function ($dq) use ($search) {
                        $dq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        $collections = $query->limit(250)->get()->map(function (DriverCashCollection $c) {
            return [
                'id' => $c->id,
                'driver_id' => $c->driver_id,
                'driver_name' => $c->driver?->name ?? 'Deleted Driver',
                'driver_email' => $c->driver?->email,
                'driver_phone' => $c->driver?->phone,
                'user_type' => 'Deliveryman',
                'amount' => (float) $c->amount,
                'payment_method' => $c->payment_method,
                'reference' => $c->reference ?: 'N/A',
                'note' => $c->note,
                'collected_by_name' => $c->collector?->name ?? 'Admin',
                'collected_at' => $c->collected_at?->toIso8601String(),
            ];
        })->values();

        $todayStart = Carbon::now()->startOfDay();
        $totalOutstanding = round((float) $drivers->sum('cash_in_hand'), 2);
        $totalCollectedAll = (float) DriverCashCollection::sum('amount');
        $totalCollectedToday = (float) DriverCashCollection::where('collected_at', '>=', $todayStart)->sum('amount');

        return $this->successResponse([
            'drivers' => $drivers,
            'collections' => $collections,
            'summary' => [
                'total_outstanding_cash' => $totalOutstanding,
                'total_collected_all_time' => round($totalCollectedAll, 2),
                'total_collected_today' => round($totalCollectedToday, 2),
                'transactions_count' => DriverCashCollection::count(),
            ],
        ], 'Cash collections retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'drivers')) {
            return $denied;
        }

        $data = $request->validate([
            'driver_id' => 'required|exists:users,id',
            'amount' => 'required|numeric|min:1',
            'payment_method' => 'required|string|max:50',
            'reference' => 'nullable|string|max:150',
            'note' => 'nullable|string|max:500',
        ]);

        $driver = User::where('id', $data['driver_id'])
            ->where('role', 'rider')
            ->first();

        if (! $driver) {
            return $this->errorResponse('Selected account is not a deliveryman/driver.', null, 422);
        }

        $cashInHand = DriverCashCollection::cashInHandForDriver($driver->id);
        $amount = round((float) $data['amount'], 2);

        if ($cashInHand <= 0) {
            return $this->errorResponse(
                "{$driver->name} has no cash in hand to collect right now.",
                null,
                422
            );
        }

        if ($amount > $cashInHand) {
            return $this->errorResponse(
                "Amount exceeds {$driver->name}'s cash in hand (Rs. " . number_format($cashInHand, 0) . ").",
                null,
                422
            );
        }

        $collection = DriverCashCollection::create([
            'driver_id' => $driver->id,
            'collected_by' => $request->user()?->id,
            'amount' => $amount,
            'payment_method' => trim($data['payment_method']),
            'reference' => isset($data['reference']) && trim($data['reference']) !== '' ? trim($data['reference']) : null,
            'note' => isset($data['note']) && trim($data['note']) !== '' ? trim($data['note']) : null,
            'collected_at' => now(),
        ]);

        $remaining = DriverCashCollection::cashInHandForDriver($driver->id);

        return $this->successResponse([
            'collection' => [
                'id' => $collection->id,
                'driver_id' => $driver->id,
                'driver_name' => $driver->name,
                'user_type' => 'Deliveryman',
                'amount' => (float) $collection->amount,
                'payment_method' => $collection->payment_method,
                'reference' => $collection->reference ?: 'N/A',
                'note' => $collection->note,
                'collected_by_name' => $request->user()?->name ?? 'Admin',
                'collected_at' => $collection->collected_at?->toIso8601String(),
            ],
            'remaining_cash_in_hand' => $remaining,
        ], "Collected Rs. " . number_format($amount, 0) . " from {$driver->name}. Remaining cash in hand: Rs. " . number_format($remaining, 0) . ".", 201);
    }
}
