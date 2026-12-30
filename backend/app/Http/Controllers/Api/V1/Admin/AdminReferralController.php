<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\Referral;
use App\Models\ReferralAuditLog;
use App\Models\ReferralSetting;
use App\Services\ReferralService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminReferralController extends BaseAdminController
{
    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $settings = ReferralSetting::current();

        $query = Referral::with([
            'referrer:id,name,email,role,phone',
            'referrerRestaurant:id,name',
            'referredUser:id,name,email,role,phone',
            'referredRestaurant:id,name',
            'qualifyingOrder:id,order_number,status,total_amount',
        ])->latest('id');

        if ($type = $request->query('type')) {
            if (in_array($type, ['customer', 'restaurant', 'rider'], true)) {
                $query->where('referral_type', $type);
            }
        }
        if ($status = $request->query('status')) {
            if (in_array($status, ['pending', 'qualified', 'rewarded', 'rejected', 'suspicious', 'revoked'], true)) {
                $query->where('status', $status);
            }
        }

        $referrals = $query->limit(250)->get();

        $stats = [
            'total' => Referral::count(),
            'pending' => Referral::where('status', 'pending')->count(),
            'rewarded' => Referral::where('status', 'rewarded')->count(),
            'suspicious' => Referral::where('status', 'suspicious')->count(),
            'rejected' => Referral::whereIn('status', ['rejected', 'revoked'])->count(),
            'customer_count' => Referral::where('referral_type', 'customer')->count(),
            'restaurant_count' => Referral::where('referral_type', 'restaurant')->count(),
            'rider_count' => Referral::where('referral_type', 'rider')->count(),
        ];

        $auditLogs = ReferralAuditLog::with('actor:id,name,email')
            ->latest('id')
            ->limit(100)
            ->get();

        return $this->successResponse([
            'settings' => $settings,
            'stats' => $stats,
            'referrals' => $referrals,
            'audit_logs' => $auditLogs,
        ], 'Referral program overview retrieved.');
    }

    public function updateSettings(Request $request, ReferralService $service): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $request->validate([
            'is_enabled' => 'required|boolean',
            'customer_enabled' => 'required|boolean',
            'restaurant_enabled' => 'required|boolean',
            'rider_enabled' => 'required|boolean',
            'customer_reward_percent' => 'required|numeric|min:1|max:100',
            'restaurant_reward_days' => 'required|integer|min:1|max:365',
            'rider_reward_days' => 'required|integer|min:1|max:365',
            'max_rewards_per_month' => 'required|integer|min:1|max:100',
            'terms_and_conditions' => 'nullable|string|max:5000',
        ]);

        $settings = ReferralSetting::current();
        $settings->update($data);

        $service->log(null, $request->user()->id, 'settings_updated', $data);

        return $this->successResponse($settings->fresh(), 'Referral settings saved successfully.');
    }

    public function review(Request $request, Referral $referral, ReferralService $service): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request, 'settings')) {
            return $denied;
        }

        $data = $request->validate([
            'action' => 'required|in:approve,reject,suspicious,revoke,suspend_referrer,suspend_referred',
            'admin_note' => 'nullable|string|max:500',
        ]);

        $action = $data['action'];
        $note = $data['admin_note'] ?? null;

        if ($action === 'approve') {
            if ($referral->referral_type === 'customer') {
                $referral->update([
                    'status' => 'rewarded',
                    'reward_status' => $referral->reward_status === 'used' ? 'used' : 'available',
                    'reward_granted_at' => $referral->reward_granted_at ?? now(),
                    'admin_note' => $note ?: 'Approved by Super Admin.',
                ]);
            } elseif ($referral->referral_type === 'restaurant') {
                $service->grantRestaurantDays($referral, (int) $referral->reward_value, $referral->qualifying_order_id);
                if ($note) {
                    $referral->update(['admin_note' => $note]);
                }
            } elseif ($referral->referral_type === 'rider') {
                $service->grantRiderDays($referral, (int) $referral->reward_value, $referral->qualifying_order_id);
                if ($note) {
                    $referral->update(['admin_note' => $note]);
                }
            }
            $service->log($referral->id, $request->user()->id, 'reward_approved', ['note' => $note]);
        } elseif ($action === 'reject') {
            $referral->update([
                'status' => 'rejected',
                'reward_status' => 'revoked',
                'admin_note' => $note ?: 'Rejected by Super Admin.',
            ]);
            $service->log($referral->id, $request->user()->id, 'referral_rejected', ['note' => $note]);
        } elseif ($action === 'suspicious') {
            $referral->update([
                'status' => 'suspicious',
                'admin_note' => $note ?: 'Flagged as suspicious by Super Admin.',
            ]);
            $service->log($referral->id, $request->user()->id, 'referral_suspicious', ['note' => $note]);
        } elseif ($action === 'revoke') {
            $referral->update([
                'status' => 'revoked',
                'reward_status' => 'revoked',
                'admin_note' => $note ?: 'Reward revoked by Super Admin.',
            ]);
            $service->log($referral->id, $request->user()->id, 'reward_revoked', ['note' => $note]);
        } elseif ($action === 'suspend_referrer' || $action === 'suspend_referred') {
            $isReferrer = $action === 'suspend_referrer';
            $targetUser = $isReferrer ? $referral->referrer : $referral->referredUser;
            $targetRestaurant = $isReferrer ? $referral->referrerRestaurant : $referral->referredRestaurant;
            $reason = $note ?: 'Suspended by Super Admin due to referral program misuse / fraud.';

            if ($targetUser) {
                $targetUser->update([
                    'is_active' => false,
                    'blocked_reason' => $reason,
                    'blocked_at' => now(),
                ]);
                $targetUser->tokens()->delete();

                // Terminate rider active subscription if applicable
                if ($targetUser->role === 'rider') {
                    \App\Models\DriverProfile::where('user_id', $targetUser->id)->update([
                        'subscription_ends_at' => now()->subDay()->toDateString(),
                    ]);
                }
            }

            if ($targetRestaurant) {
                $targetRestaurant->update([
                    'subscription_status' => 'suspended',
                    'subscription_ends_at' => now()->subDay()->toDateString(),
                ]);
            }

            $referral->update([
                'status' => 'revoked',
                'reward_status' => 'revoked',
                'admin_note' => $reason,
            ]);

            $service->log($referral->id, $request->user()->id, $isReferrer ? 'referrer_suspended' : 'referred_suspended', [
                'target_user_id' => $targetUser?->id,
                'target_restaurant_id' => $targetRestaurant?->id,
                'reason' => $reason,
            ]);
        }

        return $this->successResponse($referral->fresh(), "Referral {$action} action completed.");
    }
}
