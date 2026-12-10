<?php

namespace App\Contracts\Payments;

/**
 * Stripe-shaped payment gateway contract.
 *
 * Payloads intentionally mirror Stripe's PaymentIntent object: snake_case
 * keys, amounts in minor units (cents), a `client_secret` for client-side
 * confirmation and free-form `metadata`. Swapping the simulated driver for
 * the real Stripe SDK should not change PaymentService or the HTTP API.
 *
 * The simulated driver is stateless: amount/currency/status persistence lives
 * on App\Models\PaymentIntent, not inside the gateway.
 */
interface PaymentGateway
{
    /**
     * @param  array{amount: int, currency: string, metadata?: array<string, mixed>, idempotency_key: string}  $params
     * @return array{id: string, client_secret: string, amount: int, currency: string, status: string, metadata: array<string, mixed>}
     */
    public function createIntent(array $params): array;

    /**
     * @return array{id: string, status: string, last_payment_error?: array{message: string}|null}
     */
    public function confirmIntent(string $providerIntentId, ?string $paymentMethod = null): array;

    /**
     * @return array{id: string, status: string}
     */
    public function retrieveIntent(string $providerIntentId): array;

    /**
     * @return array{id: string, status: string}
     */
    public function refundIntent(string $providerIntentId, ?int $amountCents = null): array;
}
