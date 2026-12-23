<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Dynamic Platform Contact Details (shown on thermal receipts & invoices)
    |--------------------------------------------------------------------------
    | Override any of these in your backend/.env file without editing code.
    */
    'name' => env('BITEBOX_BRAND_NAME', 'BiteBox'),
    'tagline' => env('BITEBOX_TAGLINE', '0% Commission Food Delivery'),
    'phone' => env('BITEBOX_SUPPORT_PHONE', '+92 300 0000000'),
    'whatsapp' => env('BITEBOX_SUPPORT_WHATSAPP', '+92 300 0000000'),
    'email' => env('BITEBOX_SUPPORT_EMAIL', 'support@bitebox.pk'),
    'website' => env('BITEBOX_WEBSITE', 'bitebox.pk'),
    'address' => env('BITEBOX_SUPPORT_ADDRESS', 'Sukkur, Pakistan'),
    'footer_note' => env('BITEBOX_RECEIPT_FOOTER', 'Thank you for ordering!'),
];
