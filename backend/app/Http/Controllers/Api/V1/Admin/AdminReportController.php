<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Models\Report;
use App\Services\ExpoPushService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminReportController extends BaseAdminController
{
    private function formatReport(Report $r): array
    {
        return [
            'id' => $r->id,
            'report_number' => $r->report_number,
            'user_id' => $r->user_id,
            'user_role' => $r->user_role,
            'user' => $r->user ? [
                'id' => $r->user->id,
                'name' => $r->user->name,
                'email' => $r->user->email,
                'phone' => $r->user->phone,
                'role' => $r->user->role,
                'is_active' => (bool) $r->user->is_active,
            ] : null,
            'order_id' => $r->order_id,
            'order_number' => $r->order?->order_number,
            'category' => $r->category,
            'category_label' => Report::CATEGORIES[$r->category] ?? ucfirst(str_replace('_', ' ', $r->category)),
            'subject' => $r->subject,
            'description' => $r->description,
            'status' => $r->status,
            'status_label' => Report::STATUS_LABELS[$r->status] ?? ucfirst($r->status),
            'admin_feedback' => $r->admin_feedback,
            'admin_action' => $r->admin_action,
            'reviewer_name' => $r->reviewer?->name,
            'reviewed_at' => $r->reviewed_at?->toIso8601String(),
            'created_at' => $r->created_at?->toIso8601String(),
        ];
    }

    public function index(Request $request): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request)) {
            return $denied;
        }

        $query = Report::with(['user:id,name,email,phone,role,is_active', 'order:id,order_number', 'reviewer:id,name'])
            ->latest();

        if ($status = $request->query('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }
        if ($role = $request->query('role')) {
            if ($role !== 'all') {
                $query->where('user_role', $role);
            }
        }
        if ($q = trim((string) $request->query('q', ''))) {
            $query->where(function ($sub) use ($q) {
                $sub->where('report_number', 'like', "%{$q}%")
                    ->orWhere('subject', 'like', "%{$q}%")
                    ->orWhere('description', 'like', "%{$q}%");
            });
        }

        $reports = $query->limit(200)->get()->map(fn (Report $r) => $this->formatReport($r));

        return $this->successResponse($reports, 'Reports retrieved.');
    }

    public function update(Request $request, Report $report): JsonResponse
    {
        if ($denied = $this->ensureAdmin($request)) {
            return $denied;
        }

        $data = $request->validate([
            'status' => ['required', 'string', Rule::in(Report::STATUSES)],
            'admin_feedback' => ['nullable', 'string', 'max:2000'],
            'admin_action' => ['nullable', 'string', 'max:160'],
        ]);

        $report->update([
            'status' => $data['status'],
            'admin_feedback' => $data['admin_feedback'] ?? $report->admin_feedback,
            'admin_action' => $data['admin_action'] ?? $report->admin_action,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        $report->load(['user', 'order:id,order_number', 'reviewer:id,name']);

        // Send push alert to reporter if they have an Expo push token (rider/customer app)
        if ($report->user && ! empty($report->user->expo_push_token)) {
            $statusLabel = Report::STATUS_LABELS[$report->status] ?? ucfirst($report->status);
            ExpoPushService::sendToUser(
                $report->user,
                "Report {$report->report_number}: {$statusLabel}",
                $report->admin_feedback ?: 'Admin has updated your report status.',
                [
                    'type' => 'report_updated',
                    'report_id' => $report->id,
                    'report_number' => $report->report_number,
                    'status' => $report->status,
                ]
            );
        }

        return $this->successResponse(
            $this->formatReport($report),
            'Report updated successfully.'
        );
    }
}
