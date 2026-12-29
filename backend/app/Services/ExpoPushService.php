<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ExpoPushService
{
    public const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

    /**
     * Send a high-priority push notification to a single user via Expo Push API.
     * Safe to call even when user has no token or network is unavailable.
     */
    public static function sendToUser(?User $user, string $title, string $body, array $data = []): bool
    {
        if (! $user || empty($user->expo_push_token)) {
            return false;
        }

        $token = trim((string) $user->expo_push_token);
        if (! str_starts_with($token, 'ExponentPushToken[') && ! str_starts_with($token, 'ExpoPushToken[')) {
            return false;
        }

        try {
            $response = Http::timeout(6)
                ->acceptJson()
                ->asJson()
                ->post(self::EXPO_PUSH_URL, [
                    'to' => $token,
                    'title' => $title,
                    'body' => $body,
                    'sound' => 'default',
                    'priority' => 'high',
                    'channelId' => 'orders',
                    'data' => $data,
                ]);

            if (! $response->successful()) {
                Log::warning('Expo push failed', [
                    'user_id' => $user->id,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);
                return false;
            }

            return true;
        } catch (\Throwable $e) {
            Log::warning('Expo push exception', [
                'user_id' => $user->id,
                'error' => $e->getMessage(),
            ]);
            return false;
        }
    }
}
