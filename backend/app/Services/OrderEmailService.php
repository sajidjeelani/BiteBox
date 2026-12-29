<?php

namespace App\Services;

use App\Models\Order;
use App\Models\SubscriptionRequest;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OrderEmailService
{
    public const PREF_KEYS = [
        'new_order',
        'order_processing',
        'order_delivered',
        'order_cancelled',
        'subscription_updates',
        'reports_updates',
    ];

    public static function defaultPreferences(): array
    {
        return [
            'new_order' => true,
            'order_processing' => true,
            'order_delivered' => true,
            'order_cancelled' => true,
            'subscription_updates' => true,
            'reports_updates' => true,
        ];
    }

    public static function userWants(User $user, string $eventKey): bool
    {
        if (! $user->email) {
            return false;
        }
        $prefs = array_merge(self::defaultPreferences(), is_array($user->email_preferences) ? $user->email_preferences : []);
        return (bool) ($prefs[$eventKey] ?? true);
    }

    public static function sendHtml(string $to, string $subject, string $bodyHtml): void
    {
        if (! $to || ! filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        try {
            $wrapped = '
                <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                    <div style="background:#f97316;color:#fff;padding:16px 20px;">
                        <h2 style="margin:0;font-size:18px;">BiteBox Sukkur</h2>
                    </div>
                    <div style="padding:20px;color:#0f172a;font-size:14px;line-height:1.6;">
                        ' . $bodyHtml . '
                    </div>
                    <div style="background:#f8fafc;padding:12px 20px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;">
                        You can manage which emails you receive inside your BiteBox Account / Settings.
                    </div>
                </div>
            ';

            Mail::html($wrapped, function ($message) use ($to, $subject) {
                $message->to($to)->subject($subject);
            });
        } catch (\Throwable $e) {
            Log::warning('BiteBox email skipped/failed: ' . $e->getMessage(), [
                'to' => $to,
                'subject' => $subject,
            ]);
        }
    }

    public static function notifyOrderEvent(Order $order, string $eventType): void
    {
        $order->loadMissing(['customer', 'restaurant.owner', 'rider', 'items']);

        $eventKey = match ($eventType) {
            'new_order' => 'new_order',
            'delivered' => 'order_delivered',
            'cancelled' => 'order_cancelled',
            default => 'order_processing',
        };

        $label = match ($eventType) {
            'new_order' => 'New Order Placed',
            'confirmed' => 'Order Confirmed',
            'preparing' => 'Order Preparing',
            'ready_for_pickup' => 'Order Ready for Pickup',
            'out_for_delivery' => 'Order Picked Up',
            'delivered' => 'Order Delivered',
            'cancelled' => 'Order Cancelled',
            default => 'Order Update',
        };

        $itemsText = $order->items
            ->map(fn ($i) => "{$i->quantity}x {$i->item_name}")
            ->implode(', ');

        $subject = "BiteBox {$label} — {$order->order_number}";
        $body = "
            <p style=\"margin:0 0 10px;\"><strong>{$label}</strong></p>
            <p style=\"margin:0 0 6px;\"><strong>Order #:</strong> {$order->order_number}</p>
            <p style=\"margin:0 0 6px;\"><strong>Restaurant:</strong> " . e($order->restaurant?->name ?? 'Restaurant') . "</p>
            <p style=\"margin:0 0 6px;\"><strong>Items:</strong> " . e($itemsText) . "</p>
            <p style=\"margin:0 0 6px;\"><strong>Total:</strong> Rs. " . number_format((float) $order->total_amount, 0) . "</p>
            <p style=\"margin:0;\"><strong>Payment:</strong> " . strtoupper((string) $order->payment_method) . "</p>
        ";

        $recipients = collect();

        if ($order->customer) {
            $recipients->push($order->customer);
        }
        if ($order->restaurant?->owner) {
            $recipients->push($order->restaurant->owner);
        }
        if ($order->rider) {
            $recipients->push($order->rider);
        }

        // Notify admins for new orders, delivered, and cancelled
        if (in_array($eventType, ['new_order', 'delivered', 'cancelled'], true)) {
            $admins = User::where('role', 'admin')->where('is_active', true)->get();
            $recipients = $recipients->merge($admins);
        }

        $sent = [];
        foreach ($recipients as $user) {
            if (! $user || empty($user->email) || isset($sent[$user->email])) {
                continue;
            }
            if (self::userWants($user, $eventKey)) {
                self::sendHtml($user->email, $subject, $body);
                $sent[$user->email] = true;
            }
        }
    }

    public static function notifySubscriptionRequestSubmitted(SubscriptionRequest $req): void
    {
        $req->loadMissing('package');
        $pkgName = $req->package?->name ?? 'Package';
        $price = number_format((float) ($req->package?->price ?? 0), 0);

        $subject = "New Subscription Request — {$pkgName} ({$req->target_type})";
        $body = "
            <p style=\"margin:0 0 10px;\"><strong>New Subscription Request Received</strong></p>
            <p style=\"margin:0 0 6px;\"><strong>Applicant:</strong> " . e($req->applicant_name) . "</p>
            <p style=\"margin:0 0 6px;\"><strong>Email:</strong> " . e($req->applicant_email) . "</p>
            <p style=\"margin:0 0 6px;\"><strong>Phone:</strong> " . e($req->applicant_phone) . "</p>
            <p style=\"margin:0 0 6px;\"><strong>Type:</strong> " . ucfirst($req->target_type) . "</p>
            <p style=\"margin:0 0 6px;\"><strong>Plan:</strong> " . e($pkgName) . " (Rs. {$price})</p>
        ";

        $admins = User::where('role', 'admin')->where('is_active', true)->get();
        foreach ($admins as $admin) {
            if (self::userWants($admin, 'subscription_updates')) {
                self::sendHtml($admin->email, $subject, $body);
            }
        }

        // Confirmation email to applicant
        self::sendHtml(
            $req->applicant_email,
            "BiteBox Subscription Request Received — {$pkgName}",
            "<p>Assalam-o-Alaikum " . e($req->applicant_name) . ",</p>
             <p>We received your subscription request for the <strong>" . e($pkgName) . "</strong> plan (Rs. {$price}). Our Admin team will review and activate it shortly.</p>"
        );
    }

    public static function notifySubscriptionRequestReviewed(SubscriptionRequest $req): void
    {
        $req->loadMissing('package');
        $pkgName = $req->package?->name ?? 'Package';
        $statusLabel = ucfirst($req->status);

        $subject = "BiteBox Subscription {$statusLabel} — {$pkgName}";
        $body = "
            <p>Assalam-o-Alaikum " . e($req->applicant_name) . ",</p>
            <p>Your subscription request for <strong>" . e($pkgName) . "</strong> has been <strong>{$statusLabel}</strong>.</p>
            " . ($req->admin_note ? "<p><strong>Admin Note:</strong> " . e($req->admin_note) . "</p>" : '') . "
        ";

        if ($req->user && ! self::userWants($req->user, 'subscription_updates')) {
            return;
        }
        self::sendHtml($req->applicant_email, $subject, $body);
    }
}
