<?php

namespace App\Http\Controllers\Api\V1;

use App\Services\OrderEmailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EmailPreferenceController extends BaseApiController
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        $prefs = array_merge(
            OrderEmailService::defaultPreferences(),
            is_array($user->email_preferences) ? $user->email_preferences : []
        );

        return $this->successResponse([
            'email' => $user->email,
            'role' => $user->role,
            'preferences' => $prefs,
        ], 'Email preferences retrieved.');
    }

    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'new_order' => 'sometimes|boolean',
            'order_processing' => 'sometimes|boolean',
            'order_delivered' => 'sometimes|boolean',
            'order_cancelled' => 'sometimes|boolean',
            'subscription_updates' => 'sometimes|boolean',
            'reports_updates' => 'sometimes|boolean',
        ]);

        $merged = array_merge(
            OrderEmailService::defaultPreferences(),
            is_array($user->email_preferences) ? $user->email_preferences : [],
            $data
        );

        $user->update(['email_preferences' => $merged]);

        return $this->successResponse([
            'email' => $user->email,
            'role' => $user->role,
            'preferences' => $merged,
        ], 'Email notification preferences saved.');
    }
}
