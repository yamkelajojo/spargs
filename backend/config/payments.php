<?php

return [
    /*
     * Which gateway driver PaymentGateway resolves to. `simulated` is the
     * deterministic offline mock; `stripe` is the not-yet-implemented real
     * driver (see App\Services\Payments\StripeGateway).
     */
    'default' => env('PAYMENT_GATEWAY', 'simulated'),

    'currency' => env('PAYMENT_CURRENCY', 'zar'),

    'drivers' => [
        'stripe' => [
            'key' => env('STRIPE_SECRET'),
            'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        ],
    ],
];
