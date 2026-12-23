<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\RestaurantAd;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAdController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'ads')) {
            return $denied;
        }

        $status = $request->query('status');
        $query = RestaurantAd::with('restaurant:id,name,slug')->latest();

        if (in_array($status, ['pending', 'approved', 'rejected'], true)) {
            $query->where('status', $status);
        }

        $ads = $query->get()->map(fn ($ad) => [
            'id' => $ad->id,
            'restaurant_id' => $ad->restaurant_id,
            'restaurant_name' => $ad->restaurant?->name,
            'restaurant_slug' => $ad->restaurant?->slug,
            'title' => $ad->title,
            'subtitle' => $ad->subtitle,
            'badge_text' => $ad->badge_text,
            'cta_text' => $ad->cta_text,
            'image_url' => $ad->image_url,
            'starts_at' => $ad->starts_at?->format('Y-m-d'),
            'ends_at' => $ad->ends_at?->format('Y-m-d'),
            'status' => $ad->status,
            'admin_note' => $ad->admin_note,
            'is_active' => (bool) $ad->is_active,
            'created_at' => $ad->created_at?->toIso8601String(),
        ]);

        return $this->successResponse($ads, 'Advertisements retrieved.');
    }

    public function review(Request $request, RestaurantAd $ad): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'ads')) {
            return $denied;
        }

        $data = $request->validate([
            'status' => 'required|in:approved,rejected,pending',
            'admin_note' => 'nullable|string|max:500',
        ]);

        $ad->update([
            'status' => $data['status'],
            'admin_note' => $data['admin_note'] ?? null,
            'approved_by' => $data['status'] === 'approved' ? $request->user()->id : null,
            'approved_at' => $data['status'] === 'approved' ? now() : null,
        ]);

        return $this->successResponse($ad->fresh(), "Advertisement marked as {$data['status']}.");
    }
}
