<?php

namespace App\Services\Payments;

use App\Contracts\Payments\PaymentGateway;
use LogicException;

/**
 * Real Stripe driver placeholder.
 *
 * TODO(stripe): this is the only file that changes when the Stripe SDK is
 * installed. Map each method onto \Stripe\PaymentIntent (create/confirm/
 * retrieve/refund), keep the array shapes from PaymentGateway, and verify
 * webhooks in PaymentController::webhook before enabling them.
 */
class StripeGateway implements PaymentGateway
{
    /**
     * @param  array{key?: string|null, webhook_secret?: string|null}  $config
     */
    public function __construct(private readonly array $config = []) {}

    public function createIntent(array $params): array
    {
        $this->unavailable();
    }

    public function confirmIntent(string $providerIntentId, ?string $paymentMethod = null): array
    {
        $this->unavailable();
    }

    public function retrieveIntent(string $providerIntentId): array
    {
        $this->unavailable();
    }

    public function refundIntent(string $providerIntentId, ?int $amountCents = null): array
    {
        $this->unavailable();
    }

    private function unavailable(): never
    {
        throw new LogicException(
            'The Stripe payment driver is not configured. Keep PAYMENT_GATEWAY=simulated, or install/configure the Stripe SDK and implement StripeGateway.'
        );
    }
}
