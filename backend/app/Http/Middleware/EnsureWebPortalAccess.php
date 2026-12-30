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
        $user = $request->user();
        if (! $user) {
            return $next($request);
        }

        // L3: Use token ability issued at login when present, falling back to X-Client-Platform for legacy '*' tokens
        $token = $user->currentAccessToken();
        $abilities = is_array($token?->abilities) ? $token->abilities : ['*'];
        $isLegacyWildcard = in_array('*', $abilities, true);
        $isWebClient = in_array('portal:web', $abilities, true)
            || ($isLegacyWildcard && strtolower((string) $request->header('X-Client-Platform')) === 'web');

        if (! $isWebClient) {
            return $next($request);
        }

        if ($user->role === 'vendor') {
            $restaurant = Restaurant::with('package')->where('owner_id', $user->id)->first();
            $pkg = $restaurant?->package;
            if ($restaurant && ! $restaurant->hasActiveSubscription()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Your subscription has expired or is suspended. Please renew your plan to continue using the Web Portal.',
                    'data' => ['web_portal_locked' => true, 'package' => $pkg?->name ?? 'Expired', 'expired' => true],
                    'errors' => null,
                ], 403);
            }
            if ($pkg && ! $pkg->web_portal_access) {
                return response()->json([
                    'success' => false,
                    'message' => "Web Portal Access is not included in your {$pkg->name} plan. Please use the BiteBox Restaurant mobile app or upgrade to Silver, Gold, Women Home Chef, or Trial.",
                    'data' => ['web_portal_locked' => true, 'package' => $pkg->name],
                    'errors' => null,
                ], 403);
            }
        } elseif ($user->role === 'rider') {
            $profile = DriverProfile::with('package')->where('user_id', $user->id)->first();
            $pkg = $profile?->package;
            if ($profile && $profile->isSubscriptionExpired()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Your rider subscription has expired. Please renew your plan to continue using the Web Portal.',
                    'data' => ['web_portal_locked' => true, 'package' => $pkg?->name ?? 'Expired', 'expired' => true],
                    'errors' => null,
                ], 403);
            }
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
