<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\PaymentResource;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends BaseApiController
{
    public function __construct(
        protected OrderService $orderService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $payments = $this->orderService->getCustomerPayments($request->user());

        return $this->successResponse(
            PaymentResource::collection($payments),
            'Payment history retrieved successfully.'
        );
    }
}
