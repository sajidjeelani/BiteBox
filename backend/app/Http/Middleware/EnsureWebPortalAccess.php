<?php

namespace App\Http\Middleware;

use App\Models\DriverProfile;
use App\Models\Restaurant;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureWebPortalAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        if (strtolower((string) $request->header('X-Client-Platform')) !== 'web') {
            return $next($request);
        }

        $user = $request->user();
        if (! $user) {
            return $next($request);
        }

        if ($user->role === 'vendor') {
            $restaurant = Restaurant::with('package')->where('owner_id', $user->id)->first();
            $pkg = $restaurant?->package;
            if ($pkg && ! $pkg->web_portal_access) {
                return response()->json([
                    'success' => false,
                    'message' => "Web Portal Access is not included in your {$pkg->name} plan. Please use the BiteBox Restaurant mobile app or upgrade to Silver, Gold, or Trial.",
                    'data' => ['web_portal_locked' => true, 'package' => $pkg->name],
                    'errors' => null,
                ], 403);
            }
        } elseif ($user->role === 'rider') {
            $profile = DriverProfile::with('package')->where('user_id', $user->id)->first();
            $pkg = $profile?->package;
            if ($pkg && ! $pkg->web_portal_access) {
                return response()->json([
                    'success' => false,
                    'message' => "Web Portal Access is not included in your {$pkg->name} plan. Please use the BiteBox Rider mobile app or upgrade to Silver, Gold, or Trial.",
                    'data' => ['web_portal_locked' => true, 'package' => $pkg->name],
                    'errors' => null,
                ], 403);
            }
        }

        return $next($request);
    }
}
