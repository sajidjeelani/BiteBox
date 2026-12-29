<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Order;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReportController extends BaseApiController
{
    private function formatReport(Report $r): array
    {
        return [
            'id' => $r->id,
            'report_number' => $r->report_number,
            'user_role' => $r->user_role,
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
            'reviewed_at' => $r->reviewed_at?->toIso8601String(),
            'created_at' => $r->created_at?->toIso8601String(),
            'updated_at' => $r->updated_at?->toIso8601String(),
        ];
    }

    public function categories(): JsonResponse
    {
        $items = [];
        foreach (Report::CATEGORIES as $key => $label) {
            $items[] = ['value' => $key, 'label' => $label];
        }

        return $this->successResponse($items, 'Report categories retrieved.');
    }

    public function index(Request $request): JsonResponse
    {
        $reports = Report::with('order:id,order_number')
            ->where('user_id', $request->user()->id)
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (Report $r) => $this->formatReport($r));

        return $this->successResponse($reports, 'Your reports retrieved.');
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category' => ['required', 'string', Rule::in(array_keys(Report::CATEGORIES))],
            'subject' => ['required', 'string', 'max:160'],
            'description' => ['required', 'string', 'max:2000'],
            'order_number' => ['nullable', 'string', 'max:40'],
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
        ]);

        $orderId = $data['order_id'] ?? null;
        if (! $orderId && ! empty($data['order_number'])) {
            $found = Order::where('order_number', trim($data['order_number']))->first();
            $orderId = $found?->id;
        }

        $nextNum = 10001 + (int) Report::max('id');
        $reportNumber = 'RPT-' . $nextNum;
        while (Report::where('report_number', $reportNumber)->exists()) {
            $nextNum++;
            $reportNumber = 'RPT-' . $nextNum;
        }

        $user = $request->user();
        $report = Report::create([
            'report_number' => $reportNumber,
            'user_id' => $user->id,
            'user_role' => $user->role ?: 'customer',
            'order_id' => $orderId,
            'category' => $data['category'],
            'subject' => trim($data['subject']),
            'description' => trim($data['description']),
            'status' => 'open',
        ]);

        $report->load('order:id,order_number');

        return $this->successResponse(
            $this->formatReport($report),
            'Report submitted successfully. Admin will review it shortly.',
            201
        );
    }
}
