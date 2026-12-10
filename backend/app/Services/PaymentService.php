<?php

namespace App\Services;

use App\Contracts\Payments\PaymentGateway;
use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\PaymentIntent;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Owns the Stripe-shaped intent lifecycle and keeps it in sync with the
 * existing order `payment_status` state machine and Transaction audit trail.
 *
 * The gateway is the only external seam: simulated today, real Stripe later
 * (see App\Services\Payments\StripeGateway).
 */
class PaymentService
{
    public function __construct(
        private PaymentGateway $gateway,
        private PaymentStateMachine $paymentStateMachine,
    ) {}

    /**
     * Create (or replay, for the same idempotency key) a PaymentIntent for an
     * order. The intent id is also written to orders.payment_intent_id so a
     * future webhook can reconcile without scanning metadata.
     */
    public function createIntent(Order $order, User $user, string $idempotencyKey, array $metadata = []): PaymentIntent
    {
        if ((int) $order->customer_id !== (int) $user->id) {
            throw new AuthorizationException('Not your order');
        }

        $existing = PaymentIntent::where('idempotency_key', $idempotencyKey)->first();
        if ($existing !== null) {
            if ((int) $existing->order_id !== (int) $order->id) {
                throw new InvalidArgumentException('This idempotency key was already used for another order.');
            }

            return $existing->load('order');
        }

        $amountCents = (int) round(((float) $order->total) * 100);
        $metadata = [
            ...$metadata,
            'order_id' => (string) $order->id,
            'order_number' => $order->order_number,
        ];

        $result = $this->gateway->createIntent([
            'amount' => $amountCents,
            'currency' => (string) config('payments.currency', 'zar'),
            'metadata' => $metadata,
            'idempotency_key' => $idempotencyKey,
        ]);

        $intent = PaymentIntent::create([
            'order_id' => $order->id,
            'provider' => (string) config('payments.default', 'simulated'),
            'provider_intent_id' => $result['id'],
            'client_secret' => $result['client_secret'],
            'amount_cents' => $result['amount'] ?? $amountCents,
            'currency' => $result['currency'] ?? (string) config('payments.currency', 'zar'),
            'status' => $result['status'],
            'idempotency_key' => $idempotencyKey,
            'metadata' => $metadata,
        ]);

        $order->forceFill(['payment_intent_id' => $intent->provider_intent_id])->save();

        return $intent->load('order');
    }

    /**
     * Confirm a created intent. Idempotent: confirming an already-succeeded
     * intent returns it unchanged instead of double-crediting the order.
     */
    public function confirm(PaymentIntent $intent, string $clientSecret, User $user): PaymentIntent
    {
        $this->authorizeOrder($intent, $user);

        if (! hash_equals($intent->client_secret, $clientSecret)) {
            throw new InvalidArgumentException('The payment client secret does not match this intent.');
        }

        // Two concurrent confirms must not both mark the order paid and write
        // duplicate ledger rows: lock the intent and compare-and-set its status.
        return DB::transaction(function () use ($intent, $user) {
            $locked = PaymentIntent::whereKey($intent->getKey())->lockForUpdate()->firstOrFail();

            if ($locked->status === 'succeeded') {
                return $locked->load('order');
            }

            $result = $this->gateway->confirmIntent($locked->provider_intent_id);

            if (($result['status'] ?? null) === 'succeeded') {
                $locked->forceFill([
                    'status' => 'succeeded',
                    'last_error' => null,
                    'confirmed_at' => now(),
                ])->save();

                $order = Order::whereKey($locked->order_id)->lockForUpdate()->firstOrFail();
                if ($order->payment_status === PaymentStatus::Pending) {
                    $this->paymentStateMachine->transition($order, PaymentStatus::Paid, $user);
                }
            } else {
                $locked->forceFill([
                    'status' => $result['status'] ?? 'requires_payment_method',
                    'last_error' => $result['last_payment_error']['message'] ?? 'The payment could not be completed.',
                ])->save();
            }

            return $locked->fresh('order');
        });
    }

    public function refund(PaymentIntent $intent, ?int $amountCents, User $actor): PaymentIntent
    {
        // Lock the intent: two concurrent refunds must not both read the same
        // remaining amount and refund it twice.
        return DB::transaction(function () use ($intent, $amountCents, $actor) {
            $locked = PaymentIntent::whereKey($intent->getKey())->lockForUpdate()->firstOrFail();

            if (! in_array($locked->status, ['succeeded', 'partially_refunded'], true)) {
                throw new InvalidArgumentException('Only a succeeded payment can be refunded.');
            }

            $remaining = $locked->amount_cents - $locked->amount_refunded_cents;
            $amount = $amountCents ?? $remaining;

            if ($amount <= 0 || $amount > $remaining) {
                throw new InvalidArgumentException('The refund amount exceeds the captured amount.');
            }

            $this->gateway->refundIntent($locked->provider_intent_id, $amount);

            $totalRefunded = $locked->amount_refunded_cents + $amount;
            $fullyRefunded = $totalRefunded >= $locked->amount_cents;

            $locked->forceFill([
                'amount_refunded_cents' => $totalRefunded,
                'status' => $fullyRefunded ? 'refunded' : 'partially_refunded',
                'refunded_at' => $fullyRefunded ? now() : $locked->refunded_at,
            ])->save();

            // The order only moves to Refunded once the whole captured amount
            // is back; a partial refund leaves it Paid and is tracked here.
            if ($fullyRefunded && $locked->order->payment_status === PaymentStatus::Paid) {
                $this->paymentStateMachine->transition($locked->order, PaymentStatus::Refunded, $actor, $totalRefunded / 100);
            }

            return $locked->fresh('order');
        });
    }

    private function authorizeOrder(PaymentIntent $intent, User $user): void
    {
        if ((int) $intent->order->customer_id !== (int) $user->id) {
            throw new AuthorizationException('Not your order');
        }
    }
}
