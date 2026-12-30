<?php

return [
    /*
     * PAYMENT_GATEWAY selects the server-side execution driver only.
     *
     * It is not the customer's payment method. Orders store the customer-facing
     * provider brand (card -> stripe, ozow, payfast); Ozow and PayFast are
     * simulated checkout methods handled by the simulator, not gateway drivers.
     * Only 'simulated' executes payments today. Anything else fails loudly with
     * an actionable configuration error instead of silently falling back.
     */
    'default' => env('PAYMENT_GATEWAY', 'simulated'),

    'currency' => env('PAYMENT_CURRENCY', 'zar'),

    /*
     * Driver configuration exists only for drivers the application knows how
     * to resolve. Live provider credentials are not exposed until those drivers
     * are actually implemented.
     */
    'drivers' => [
        // Placeholder only: StripeGateway currently reports the live driver unavailable.
        'stripe' => [
            'key' => env('STRIPE_SECRET'),
            'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),
        ],
    ],
];
