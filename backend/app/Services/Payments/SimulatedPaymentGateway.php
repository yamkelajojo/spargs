<?php

namespace App\Services\Payments;

use App\Contracts\Payments\PaymentGateway;
use InvalidArgumentException;

/** Deterministic, offline stand-in for the supported online payment choices. */
class SimulatedPaymentGateway implements PaymentGateway
{
    private const PREFIX = 'pi_sim_';

    public function createIntent(array $params): array
    {
        $idempotencyKey = (string) ($params['idempotency_key'] ?? '');
        $metadata = $params['metadata'] ?? [];
        $declines = ($metadata['test_outcome'] ?? 'success') === 'decline';

        $suffix = substr(hash('sha256', $idempotencyKey), 0, 24);
        $provider = (string) ($metadata['payment_provider'] ?? 'stripe');
        $prefix = $provider === 'stripe' ? self::PREFIX : self::PREFIX.$provider.'_';
        $id = $prefix.($declines ? 'decline_' : 'ok_').$suffix;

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
            $provider = str_starts_with($providerIntentId, self::PREFIX.'ozow_')
                ? 'Ozow'
                : (str_starts_with($providerIntentId, self::PREFIX.'payfast_') ? 'PayFast' : null);

            return [
                'id' => $providerIntentId,
                'status' => 'requires_payment_method',
                'last_payment_error' => [
                    'message' => $provider === null
                        ? 'Your card was declined. (Simulated decline: test card ending 0002.)'
                        : "The simulated {$provider} payment was declined.",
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
