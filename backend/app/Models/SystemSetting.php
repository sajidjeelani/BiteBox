<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    protected $fillable = ['key', 'value'];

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
}
