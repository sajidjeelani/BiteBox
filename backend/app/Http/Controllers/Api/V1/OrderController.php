<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\StoreOrderRequest;
use App\Http\Resources\OrderResource;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends BaseApiController
{
    public function __construct(
        protected OrderService $orderService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $scope = $request->query('scope'); // null | active | history
        $orders = $this->orderService->getCustomerOrders($request->user(), $scope);

        return $this->successResponse(
            OrderResource::collection($orders),
            'Orders retrieved successfully.'
        );
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        $storeStatus = \App\Models\SystemSetting::ordersStatus();
        if (! $storeStatus['accepting_orders']) {
            $reason = $storeStatus['close_reason']
                ?: 'We are temporarily not accepting new orders right now. Please try again shortly.';
            return $this->errorResponse($reason, ['store_closed' => true, 'close_reason' => $reason], 423);
        }

        $order = $this->orderService->placeCodOrder(
            $request->user(),
            $request->validated()
        );

        return $this->successResponse(
            new OrderResource($order),
            'Order placed successfully via Cash on Delivery.',
            201
        );
    }

    public function show(Request $request, string $identifier): JsonResponse
    {
        $order = $this->orderService->getCustomerOrderDetail($request->user(), $identifier);

        return $this->successResponse(
            new OrderResource($order),
            'Order details retrieved successfully.'
        );
    }
}
