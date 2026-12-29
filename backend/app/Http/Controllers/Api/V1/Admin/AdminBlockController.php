<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminBlockController extends BaseAdminController
{
    private function ensureSuperAdmin(Request $request): ?JsonResponse
    {
        $user = $request->user();
        if (! $user || $user->role !== 'admin' || ! $user->is_super_admin) {
            return $this->errorResponse('Forbidden: Only Super Admin can block or unblock accounts.', null, 403);
        }

        return null;
    }

    /**
     * PATCH /api/v1/admin/users/{user}/block — Block or unblock a customer or rider.
     */
    public function toggleUserBlock(Request $request, User $user): JsonResponse
    {
        if ($denied = $this->ensureSuperAdmin($request)) {
            return $denied;
        }

        if ($user->id === $request->user()->id) {
            return $this->errorResponse('You cannot block your own Super Admin account.', null, 422);
        }

        if ($user->role === 'admin' && $user->is_super_admin) {
            return $this->errorResponse('Super Admin accounts cannot be blocked.', null, 422);
        }

        $data = $request->validate([
            'blocked' => 'required|boolean',
            'reason' => 'nullable|string|max:255',
        ]);

        $blocked = (bool) $data['blocked'];
        $updates = [
            'is_active' => ! $blocked,
            'blocked_reason' => $blocked ? (trim((string) ($data['reason'] ?? '')) ?: 'Blocked by Super Admin.') : null,
            'blocked_at' => $blocked ? now() : null,
        ];

        if ($blocked && $user->role === 'rider') {
            $updates['is_online'] = false;
        }

        $user->update($updates);

        // Immediately revoke all active login tokens when blocked
        if ($blocked) {
            $user->tokens()->delete();
        }

        return $this->successResponse([
            'id' => $user->id,
            'name' => $user->name,
            'role' => $user->role,
            'is_active' => (bool) $user->is_active,
            'blocked_reason' => $user->blocked_reason,
            'blocked_at' => $user->blocked_at?->toIso8601String(),
        ], $blocked ? "{$user->name} has been blocked." : "{$user->name} has been unblocked.");
    }

    /**
     * PATCH /api/v1/admin/restaurants/{restaurant}/block — Block or unblock a restaurant.
     */
    public function toggleRestaurantBlock(Request $request, Restaurant $restaurant): JsonResponse
    {
        if ($denied = $this->ensureSuperAdmin($request)) {
            return $denied;
        }

        $data = $request->validate([
            'blocked' => 'required|boolean',
            'reason' => 'nullable|string|max:255',
        ]);

        $blocked = (bool) $data['blocked'];
        $restaurant->update([
            'is_active' => ! $blocked,
            'is_open' => $blocked ? false : $restaurant->is_open,
            'blocked_reason' => $blocked ? (trim((string) ($data['reason'] ?? '')) ?: 'Blocked by Super Admin.') : null,
            'blocked_at' => $blocked ? now() : null,
        ]);

        return $this->successResponse([
            'id' => $restaurant->id,
            'name' => $restaurant->name,
            'is_active' => (bool) $restaurant->is_active,
            'is_open' => (bool) $restaurant->is_open,
            'blocked_reason' => $restaurant->blocked_reason,
            'blocked_at' => $restaurant->blocked_at?->toIso8601String(),
        ], $blocked ? "{$restaurant->name} has been blocked." : "{$restaurant->name} has been unblocked.");
    }
}
