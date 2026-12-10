<?php

namespace App\Services\Payments;

use App\Contracts\Payments\PaymentGateway;
use InvalidArgumentException;

/**
 * Deterministic, offline stand-in for Stripe.
 *
 * No network, no keys and no card data: the outcome is derived from the
 * intent id. A metadata flag `test_outcome=decline` at creation produces an
 * id containing `_decline_`, which every later call (confirm, retrieve,
 * refund) can read back without shared memory between HTTP requests.
 */
class SimulatedStripeGateway implements PaymentGateway
{
    private const PREFIX = 'pi_sim_';

    public function createIntent(array $params): array
    {
        $idempotencyKey = (string) ($params['idempotency_key'] ?? '');
        $metadata = $params['metadata'] ?? [];
        $declines = ($metadata['test_outcome'] ?? 'success') === 'decline';

        $suffix = substr(hash('sha256', $idempotencyKey), 0, 24);
        $id = self::PREFIX.($declines ? 'decline_' : 'ok_').$suffix;

        return [
            'id' => $id,
            'client_secret' => $id.'_secret_'.substr(hash('sha256', $id.'|client'), 0, 16),
            'amount' => (int) $params['amount'],
            'currency' => strtolower((string) ($params['currency'] ?? 'zar')),
            'status' => 'requires_confirmation',
            'metadata' => $metadata,
        ];
    }

    public function confirmIntent(string $providerIntentId, ?string $paymentMethod = null): array
    {
        $this->assertKnown($providerIntentId);

        if ($this->declines($providerIntentId)) {
            return [
                'id' => $providerIntentId,
                'status' => 'requires_payment_method',
                'last_payment_error' => [
                    'message' => 'Your card was declined. (Simulated decline: test card ending 0002.)',
                ],
            ];
        }

        return ['id' => $providerIntentId, 'status' => 'succeeded'];
    }

    public function retrieveIntent(string $providerIntentId): array
    {
        $this->assertKnown($providerIntentId);

        return [
            'id' => $providerIntentId,
            'status' => $this->declines($providerIntentId) ? 'requires_payment_method' : 'succeeded',
        ];
    }

    public function refundIntent(string $providerIntentId, ?int $amountCents = null): array
    {
        $this->assertKnown($providerIntentId);

        if ($this->declines($providerIntentId)) {
            throw new InvalidArgumentException('Only a succeeded payment can be refunded.');
        }

        return ['id' => $providerIntentId, 'status' => 'refunded'];
    }

    private function declines(string $providerIntentId): bool
    {
        return str_contains($providerIntentId, '_decline_');
    }

    private function assertKnown(string $providerIntentId): void
    {
        if (! str_starts_with($providerIntentId, self::PREFIX)) {
            throw new InvalidArgumentException("No such payment intent: {$providerIntentId}");
        }
    }
}
