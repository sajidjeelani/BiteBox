<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\DriverReview;
use App\Models\Order;
use App\Models\OrderFeedback;
use App\Models\Restaurant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderFeedbackController extends BaseApiController
{
    public function show(Request $request, Order $order): JsonResponse
    {
        if ((int) $order->customer_id !== (int) $request->user()->id) {
            return $this->errorResponse('Forbidden.', null, 403);
        }

        $feedback = OrderFeedback::where('order_id', $order->id)->first();

        return $this->successResponse($feedback, 'Feedback retrieved.');
    }

    public function store(Request $request, Order $order): JsonResponse
    {
        $user = $request->user();
        if ((int) $order->customer_id !== (int) $user->id) {
            return $this->errorResponse('Forbidden: You can only rate your own orders.', null, 403);
        }

        if ($order->status !== 'delivered') {
            return $this->errorResponse('Feedback can only be submitted after the order is delivered.', null, 422);
        }

        if (OrderFeedback::where('order_id', $order->id)->exists()) {
            return $this->errorResponse('You have already submitted feedback for this order.', null, 422);
        }

        $rules = [
            'food_rating' => 'required|integer|min:1|max:5',
            'food_comment' => 'nullable|string|max:1000',
            'restaurant_rating' => 'required|integer|min:1|max:5',
            'restaurant_comment' => 'nullable|string|max:1000',
            'rider_rating' => $order->rider_id ? 'nullable|integer|min:1|max:5' : 'nullable',
            'rider_comment' => 'nullable|string|max:1000',
        ];

        $data = $request->validate($rules);

        $feedback = OrderFeedback::create([
            'order_id' => $order->id,
            'customer_id' => $user->id,
            'restaurant_id' => $order->restaurant_id,
            'rider_id' => $order->rider_id,
            'food_rating' => (int) $data['food_rating'],
            'food_comment' => $data['food_comment'] ?? null,
            'restaurant_rating' => (int) $data['restaurant_rating'],
            'restaurant_comment' => $data['restaurant_comment'] ?? null,
            'rider_rating' => ($order->rider_id && ! empty($data['rider_rating'])) ? (int) $data['rider_rating'] : null,
            'rider_comment' => $data['rider_comment'] ?? null,
        ]);

        // Recalculate restaurant average rating & review count
        $restaurant = Restaurant::find($order->restaurant_id);
        if ($restaurant) {
            $avg = OrderFeedback::where('restaurant_id', $restaurant->id)->avg('restaurant_rating');
            $count = OrderFeedback::where('restaurant_id', $restaurant->id)->count();
            $restaurant->update([
                'rating' => round((float) $avg, 2),
                'total_reviews' => $count,
            ]);
        }

        // Sync rider rating into driver_reviews so Driver & Admin portals reflect it automatically
        if ($order->rider_id && $feedback->rider_rating) {
            DriverReview::updateOrCreate(
                [
                    'order_id' => $order->id,
                    'customer_id' => $user->id,
                ],
                [
                    'driver_id' => $order->rider_id,
                    'rating' => $feedback->rider_rating,
                    'comment' => $feedback->rider_comment,
                ]
            );
        }

        return $this->successResponse(
            $feedback,
            'Thank you for your feedback!',
            201
        );
    }
}
