<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    protected $fillable = ['key', 'value'];

    /**
     * Canonical schema + defaults for Business Setup settings.
     * Types: 'string' | 'bool' | 'int' | 'float'
     */
    public const BUSINESS_SCHEMA = [
        // Company Information
        'company_name' => ['type' => 'string', 'default' => 'BiteBox'],
        'company_tagline' => ['type' => 'string', 'default' => '0% Commission Food Delivery'],
        'company_email' => ['type' => 'string', 'default' => 'support@bitebox.pk'],
        'company_phone' => ['type' => 'string', 'default' => '+92 71 5620000'],
        'company_whatsapp' => ['type' => 'string', 'default' => '+92 300 0000000'],
        'company_country' => ['type' => 'string', 'default' => 'Pakistan'],
        'company_address' => ['type' => 'string', 'default' => 'Main Military Road, Sukkur'],
        'company_website' => ['type' => 'string', 'default' => ''],
        'company_latitude' => ['type' => 'string', 'default' => '27.7052'],
        'company_longitude' => ['type' => 'string', 'default' => '68.8574'],
        'company_logo_url' => ['type' => 'string', 'default' => ''],
        'company_favicon_url' => ['type' => 'string', 'default' => ''],
        'receipt_footer' => ['type' => 'string', 'default' => 'Thank you for ordering with BiteBox!'],

        // General Settings
        'timezone' => ['type' => 'string', 'default' => 'Asia/Karachi'],
        'time_format' => ['type' => 'string', 'default' => '12h'],
        'currency_code' => ['type' => 'string', 'default' => 'PKR'],
        'currency_symbol' => ['type' => 'string', 'default' => 'Rs.'],
        'currency_position' => ['type' => 'string', 'default' => 'left'],
        'decimal_digits' => ['type' => 'int', 'default' => 0],
        'copyright_text' => ['type' => 'string', 'default' => '© 2026 BiteBox Technologies. All rights reserved.'],
        'cookies_text' => ['type' => 'string', 'default' => 'We use necessary cookies to enhance your browsing experience and remember your preferences.'],
        'cookies_enabled' => ['type' => 'bool', 'default' => false],

        // Business Rule Settings
        'default_commission_pct' => ['type' => 'float', 'default' => 0],
        'delivery_commission_pct' => ['type' => 'float', 'default' => 0],
        'free_delivery_over_enabled' => ['type' => 'bool', 'default' => false],
        'free_delivery_over_amount' => ['type' => 'float', 'default' => 2500],
        'free_delivery_distance_enabled' => ['type' => 'bool', 'default' => false],
        'free_delivery_distance_km' => ['type' => 'float', 'default' => 0],
        'veg_nonveg_enabled' => ['type' => 'bool', 'default' => true],
        'commission_model_enabled' => ['type' => 'bool', 'default' => false],
        'subscription_model_enabled' => ['type' => 'bool', 'default' => true],
        'include_tax_enabled' => ['type' => 'bool', 'default' => false],
        'admin_order_notification_enabled' => ['type' => 'bool', 'default' => true],
        'order_notification_type' => ['type' => 'string', 'default' => 'manual'],
        'additional_charge_enabled' => ['type' => 'bool', 'default' => false],
        'additional_charge_name' => ['type' => 'string', 'default' => 'Service Fee'],
        'additional_charge_amount' => ['type' => 'float', 'default' => 0],
        'partial_payment_enabled' => ['type' => 'bool', 'default' => false],
        'partial_payment_method' => ['type' => 'string', 'default' => 'both'],
        'guest_checkout_enabled' => ['type' => 'bool', 'default' => false],
        'country_picker_enabled' => ['type' => 'bool', 'default' => false],
    ];

    public static function getValue(string $key, mixed $default = null): mixed
    {
        $row = static::where('key', $key)->first();
        if (! $row) {
            return $default;
        }

        return $row->value;
    }

    public static function setValue(string $key, mixed $value): void
    {
        static::updateOrCreate(
            ['key' => $key],
            ['value' => is_bool($value) ? ($value ? '1' : '0') : (is_array($value) ? json_encode($value) : (string) $value)]
        );
    }

    public static function ordersStatus(): array
    {
        $raw = static::getValue('orders_accepting_enabled', '1');
        $accepting = ! in_array($raw, ['0', 'false', '', null], true);
        $reason = (string) static::getValue('orders_close_reason', '');

        return [
            'accepting_orders' => $accepting,
            'close_reason' => $reason,
        ];
    }

    public static function businessSettings(): array
    {
        $stored = static::whereIn('key', array_keys(self::BUSINESS_SCHEMA))
            ->pluck('value', 'key')
            ->all();

        $configFallbacks = [
            'company_name' => config('bitebox.name', 'BiteBox'),
            'company_tagline' => config('bitebox.tagline', '0% Commission Food Delivery'),
            'company_email' => config('bitebox.email', 'support@bitebox.pk'),
            'company_phone' => config('bitebox.phone', '+92 71 5620000'),
            'company_whatsapp' => config('bitebox.whatsapp', '+92 300 0000000'),
            'company_website' => config('bitebox.website', ''),
            'company_address' => config('bitebox.address', 'Main Military Road, Sukkur'),
            'receipt_footer' => config('bitebox.receipt_footer', 'Thank you for ordering with BiteBox!'),
        ];

        $result = [];
        foreach (self::BUSINESS_SCHEMA as $key => $meta) {
            $raw = array_key_exists($key, $stored)
                ? $stored[$key]
                : ($configFallbacks[$key] ?? $meta['default']);

            $result[$key] = match ($meta['type']) {
                'bool' => ! in_array($raw, [false, 0, '0', 'false', '', null], true),
                'int' => (int) $raw,
                'float' => (float) $raw,
                default => (string) ($raw ?? ''),
            };
        }

        return $result;
    }

    public static function saveBusinessSettings(array $data): array
    {
        foreach (self::BUSINESS_SCHEMA as $key => $meta) {
            if (! array_key_exists($key, $data)) {
                continue;
            }
            $value = $data[$key];
            if ($meta['type'] === 'bool') {
                static::setValue($key, (bool) $value);
            } elseif ($meta['type'] === 'int') {
                static::setValue($key, (int) $value);
            } elseif ($meta['type'] === 'float') {
                static::setValue($key, (float) $value);
            } else {
                static::setValue($key, trim((string) ($value ?? '')));
            }
        }

        return static::businessSettings();
    }
}
