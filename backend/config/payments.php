<?php

return [
    /*
     * Payment execution stays simulated by default. The selected method is
     * saved per order (Stripe/card, Ozow, or PayFast); selecting an unsupported
     * live driver fails loudly instead of silently using the simulator.
     */
    'default' => env('PAYMENT_GATEWAY', 'simulated'),

    'currency' => env('PAYMENT_CURRENCY', 'zar'),

    'drivers' => [
        'stripe' => [
            'key' => env('STRIPE_SECRET'),
            'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        ],
        'ozow' => [
            'client_id' => env('OZOW_CLIENT_ID'),
            'client_secret' => env('OZOW_CLIENT_SECRET'),
            'subscription_key' => env('OZOW_SUBSCRIPTION_KEY'),
            'base_url' => env('OZOW_BASE_URL', 'https://stagingone.ozow.com/v1'),
            'webhook_secret' => env('OZOW_WEBHOOK_SECRET'),
        ],
        'payfast' => [
            'merchant_id' => env('PAYFAST_MERCHANT_ID'),
            'merchant_key' => env('PAYFAST_MERCHANT_KEY'),
            'passphrase' => env('PAYFAST_PASSPHRASE'),
            'base_url' => env('PAYFAST_BASE_URL', 'https://sandbox.payfast.co.za'),
        ],
    ],
];
