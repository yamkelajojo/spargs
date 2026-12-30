<?php

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Models\Order;
use App\Models\PaymentIntent;
use Illuminate\Support\Str;

class SimulatedStripeGateway
{
    /**
     * Create a payment intent for an order.
     */
    public function createIntent(Order $order, string $currency = 'ZAR'): PaymentIntent
    {
        $amountCents = (int) round(((float) $order->total) * 100);
        $provider = $order->paymentProvider() ?? 'stripe';
        $intent = PaymentIntent::create([
            'order_id' => $order->id,
            'provider' => $provider,
            'provider_intent_id' => 'sim_' . Str::random(16),
            'client_secret' => 'secret_' . Str::random(32),
            'amount_cents' => $amountCents,
            'currency' => $currency,
            'status' => PaymentStatus::PENDING->value,
            'idempotency_key' => Str::uuid()->toString(),
            'metadata' => [
                'order_service' => $order->service,
                'service_group' => $order->service_group,
                'payment_provider' => $provider,
                'payment_driver' => (string) config('payments.default', 'simulated'),
            ],
        ]);

        return $intent;
    }

    /**
     * Confirm the payment intent (simulated auto-success).
     */
    public function confirm(PaymentIntent $intent, bool $simulateFailure = false): PaymentIntent
    {
        if ($intent->status !== PaymentStatus::PENDING->value) {
            throw new \Exception('Intent already processed');
        }

        $intent->status = $simulateFailure ? PaymentStatus::FAILED->value : PaymentStatus::SUCCEEDED->value;
        $intent->save();

        // Update order status
        $order = $intent->order;
        if ($intent->status === PaymentStatus::SUCCEEDED->value) {
            $order->payment_status = PaymentStatus::SUCCEEDED->value;
            $order->save();
        }

        return $intent;
    }
}
