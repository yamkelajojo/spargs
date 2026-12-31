<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Order;
use App\Models\Store;
use App\Models\User;
use App\Services\OrderStateMachine;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentGatewayTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private Store $store;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create(['role' => UserRole::Customer]);
        $this->store = Store::create([
            'name' => 'Spargs Kokstad',
            'slug' => 'kokstad',
            'address' => '1 Test Road',
            'city' => 'Kokstad',
            'province' => 'KwaZulu-Natal',
            'postal_code' => '4700',
            'phone' => '',
            'latitude' => -30.5472,
            'longitude' => 29.4244,
            'delivery_radius_km' => 10,
            'is_active' => true,
        ]);
    }

    public function test_intent_creation_is_idempotent_and_stored_on_the_order(): void
    {
        $order = $this->makeOrder();

        $first = $this->actingAs($this->customer)
            ->postJson('/api/payments/intent', [
                'order_id' => $order->id,
                'idempotency_key' => 'checkout-attempt-1',
            ])
            ->assertCreated()
            ->assertJsonPath('data.amount_cents', 10000)
            ->assertJsonPath('data.currency', 'zar')
            ->assertJsonPath('data.provider', 'stripe')
            ->assertJsonPath('data.metadata.payment_provider', 'stripe')
            ->assertJsonPath('data.metadata.payment_driver', 'simulated')
            ->assertJsonPath('data.status', 'requires_confirmation');

        $this->assertStringStartsWith('pi_sim_ok_', $first->json('data.provider_intent_id'));
        $this->assertSame($first->json('data.provider_intent_id'), $order->fresh()->payment_intent_id);

        $replay = $this->actingAs($this->customer)
            ->postJson('/api/payments/intent', [
                'order_id' => $order->id,
                'idempotency_key' => 'checkout-attempt-1',
            ])
            ->assertCreated();

        $this->assertSame($first->json('data.provider_intent_id'), $replay->json('data.provider_intent_id'));
        $this->assertDatabaseCount('payment_intents', 1);
    }

    public function test_ozow_and_payfast_orders_use_the_simulator_and_store_the_selected_provider(): void
    {
        foreach (['ozow', 'payfast'] as $provider) {
            $order = $this->makeOrder($provider);
            $response = $this->actingAs($this->customer)
                ->postJson('/api/payments/intent', [
                    'order_id' => $order->id,
                    'idempotency_key' => 'provider-'.$provider.'-'.$order->id,
                ])
                ->assertCreated()
                ->assertJsonPath('data.provider', $provider)
                ->assertJsonPath('data.status', 'requires_confirmation');

            $intent = $response->json('data');
            $this->assertSame($provider, $intent['metadata']['payment_provider']);
            $this->assertSame('simulated', $intent['metadata']['payment_driver']);

            $this->actingAs($this->customer)
                ->postJson('/api/payments/confirm', [
                    'payment_intent_id' => $intent['provider_intent_id'],
                    'client_secret' => $intent['client_secret'],
                ])
                ->assertOk()
                ->assertJsonPath('data.status', 'succeeded');

            $this->assertSame(PaymentStatus::Paid, $order->fresh()->payment_status);
        }
    }

    public function test_cancelling_a_paid_ozow_order_refunds_it_through_the_simulator(): void
    {
        $order = $this->makeOrder('ozow');
        $intent = $this->createIntent($order);
        $this->actingAs($this->customer)->postJson('/api/payments/confirm', [
            'payment_intent_id' => $intent['provider_intent_id'],
            'client_secret' => $intent['client_secret'],
        ])->assertOk();

        app(OrderStateMachine::class)->transition($order->fresh(), OrderStatus::Cancelled, $this->customer, [
            'reason' => 'test cancellation',
        ]);

        $this->assertSame(PaymentStatus::Refunded, $order->fresh()->payment_status);
        $this->assertDatabaseHas('payment_intents', [
            'provider_intent_id' => $intent['provider_intent_id'],
            'status' => 'refunded',
        ]);
    }

    public function test_cancelling_a_paid_payfast_order_refunds_it_through_the_simulator(): void
    {
        $order = $this->makeOrder('payfast');
        $intent = $this->createIntent($order);
        $this->actingAs($this->customer)->postJson('/api/payments/confirm', [
            'payment_intent_id' => $intent['provider_intent_id'],
            'client_secret' => $intent['client_secret'],
        ])->assertOk();

        app(OrderStateMachine::class)->transition($order->fresh(), OrderStatus::Cancelled, $this->customer, [
            'reason' => 'test cancellation',
        ]);

        $this->assertSame(PaymentStatus::Refunded, $order->fresh()->payment_status);
        $this->assertDatabaseHas('payment_intents', [
            'provider_intent_id' => $intent['provider_intent_id'],
            'provider' => 'payfast',
            'status' => 'refunded',
        ]);
    }

    public function test_staff_can_refund_ozow_and_payfast_payments_through_the_simulator(): void
    {
        $developer = User::factory()->create(['role' => UserRole::Developer]);

        foreach (['ozow', 'payfast'] as $method) {
            $order = $this->makeOrder($method);
            $intent = $this->createIntent($order);

            $this->actingAs($this->customer)
                ->postJson('/api/payments/confirm', [
                    'payment_intent_id' => $intent['provider_intent_id'],
                    'client_secret' => $intent['client_secret'],
                ])
                ->assertOk();

            $this->actingAs($developer)
                ->postJson("/api/payments/{$intent['provider_intent_id']}/refund")
                ->assertOk()
                ->assertJsonPath('data.provider', $method)
                ->assertJsonPath('data.status', 'refunded');

            $this->assertSame(PaymentStatus::Refunded, $order->fresh()->payment_status);
        }
    }

    public function test_confirming_a_successful_intent_marks_the_order_paid_once(): void
    {
        $order = $this->makeOrder();
        $intent = $this->createIntent($order);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent['provider_intent_id'],
                'client_secret' => $intent['client_secret'],
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'succeeded');

        $this->assertSame(PaymentStatus::Paid, $order->fresh()->payment_status);
        $this->assertDatabaseHas('transactions', ['order_id' => $order->id, 'type' => 'payment', 'amount' => 100]);

        // Confirming again is a no-op, not a second charge.
        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent['provider_intent_id'],
                'client_secret' => $intent['client_secret'],
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'succeeded');

        $this->assertSame(1, \App\Models\Transaction::where('order_id', $order->id)->where('type', 'payment')->count());
    }

    public function test_a_wrong_client_secret_cannot_confirm(): void
    {
        $order = $this->makeOrder();
        $intent = $this->createIntent($order);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent['provider_intent_id'],
                'client_secret' => 'pi_sim_ok_wrong_secret',
            ])
            ->assertUnprocessable();

        $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);
    }

    public function test_a_declined_test_card_keeps_the_order_pending_with_an_error(): void
    {
        $order = $this->makeOrder();

        $intent = $this->actingAs($this->customer)
            ->postJson('/api/payments/intent', [
                'order_id' => $order->id,
                'idempotency_key' => 'decline-attempt',
                'test_outcome' => 'decline',
            ])
            ->assertCreated();

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent->json('data.provider_intent_id'),
                'client_secret' => $intent->json('data.client_secret'),
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'requires_payment_method')
            ->assertJsonPath('data.last_error', 'Your card was declined. (Simulated decline: test card ending 0002.)');

        $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);
        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_ozow_and_payfast_declines_keep_the_order_pending_with_a_provider_error(): void
    {
        foreach (['ozow' => 'Ozow', 'payfast' => 'PayFast'] as $method => $label) {
            $order = $this->makeOrder($method);

            $intent = $this->actingAs($this->customer)
                ->postJson('/api/payments/intent', [
                    'order_id' => $order->id,
                    'idempotency_key' => 'decline-'.$method.'-'.$order->id,
                    'test_outcome' => 'decline',
                ])
                ->assertCreated()
                ->assertJsonPath('data.provider', $method);

            $this->actingAs($this->customer)
                ->postJson('/api/payments/confirm', [
                    'payment_intent_id' => $intent->json('data.provider_intent_id'),
                    'client_secret' => $intent->json('data.client_secret'),
                ])
                ->assertOk()
                ->assertJsonPath('data.status', 'requires_payment_method')
                ->assertJsonPath('data.last_error', "The simulated {$label} payment was declined.");

            $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);
        }

        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_expired_payment_window_rejects_intent_creation_and_confirmation_with_a_clear_message(): void
    {
        $expired = $this->makeOrder('ozow');
        $expired->forceFill(['checkout_expires_at' => now()->subMinute()])->save();

        $this->actingAs($this->customer)
            ->postJson('/api/payments/intent', [
                'order_id' => $expired->id,
                'idempotency_key' => 'expired-create-'.$expired->id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'The payment window for this order has expired.');

        $confirmOrder = $this->makeOrder('payfast');
        $intent = $this->createIntent($confirmOrder);
        $confirmOrder->forceFill(['checkout_expires_at' => now()->subMinute()])->save();

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent['provider_intent_id'],
                'client_secret' => $intent['client_secret'],
            ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'The payment window for this order has expired.');

        $this->assertSame(PaymentStatus::Pending, $confirmOrder->fresh()->payment_status);
        $this->assertDatabaseCount('transactions', 0);
    }

    public function test_customer_cancellation_of_paid_card_order_refunds_through_api(): void
    {
        $order = $this->makeOrder('card');
        $intent = $this->createIntent($order);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent['provider_intent_id'],
                'client_secret' => $intent['client_secret'],
            ])
            ->assertOk();

        $this->assertSame(PaymentStatus::Paid, $order->fresh()->payment_status);

        $this->actingAs($this->customer)
            ->postJson("/api/orders/{$order->id}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertSame(PaymentStatus::Refunded, $order->fresh()->payment_status);
        $this->assertDatabaseHas('payment_intents', [
            'provider_intent_id' => $intent['provider_intent_id'],
            'status' => 'refunded',
        ]);
        $this->assertDatabaseHas('transactions', ['order_id' => $order->id, 'type' => 'refund']);
    }

    public function test_customer_cancellation_of_paid_ozow_order_refunds_through_api(): void
    {
        $order = $this->makeOrder('ozow');
        $intent = $this->createIntent($order);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent['provider_intent_id'],
                'client_secret' => $intent['client_secret'],
            ])
            ->assertOk();

        $this->actingAs($this->customer)
            ->postJson("/api/orders/{$order->id}/cancel")
            ->assertOk();

        $this->assertSame(PaymentStatus::Refunded, $order->fresh()->payment_status);
        $this->assertDatabaseHas('payment_intents', [
            'provider_intent_id' => $intent['provider_intent_id'],
            'provider' => 'ozow',
            'status' => 'refunded',
        ]);
    }

    public function test_customer_cancellation_of_paid_payfast_order_refunds_through_api(): void
    {
        $order = $this->makeOrder('payfast');
        $intent = $this->createIntent($order);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent['provider_intent_id'],
                'client_secret' => $intent['client_secret'],
            ])
            ->assertOk();

        $this->actingAs($this->customer)
            ->postJson("/api/orders/{$order->id}/cancel")
            ->assertOk();

        $this->assertSame(PaymentStatus::Refunded, $order->fresh()->payment_status);
        $this->assertDatabaseHas('payment_intents', [
            'provider_intent_id' => $intent['provider_intent_id'],
            'provider' => 'payfast',
            'status' => 'refunded',
        ]);
    }

    public function test_customer_cancellation_of_unpaid_online_order_does_not_refund(): void
    {
        $order = $this->makeOrder('card');
        $this->createIntent($order); // intent created but not confirmed/paid

        $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);

        $this->actingAs($this->customer)
            ->postJson("/api/orders/{$order->id}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);
        $this->assertDatabaseMissing('transactions', ['order_id' => $order->id, 'type' => 'refund']);
    }

    public function test_customer_cancellation_of_cash_order_does_not_refund(): void
    {
        $order = $this->makeOrder('cash_on_delivery');

        $this->actingAs($this->customer)
            ->postJson("/api/orders/{$order->id}/cancel")
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);
        $this->assertDatabaseMissing('transactions', ['order_id' => $order->id, 'type' => 'refund']);
    }

    public function test_customer_cancellation_of_refunded_order_does_not_double_refund(): void
    {
        $order = $this->makeOrder('card');
        $intent = $this->createIntent($order);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent['provider_intent_id'],
                'client_secret' => $intent['client_secret'],
            ])
            ->assertOk();

        $this->actingAs($this->customer)
            ->postJson("/api/orders/{$order->id}/cancel")
            ->assertOk();

        $this->assertSame(PaymentStatus::Refunded, $order->fresh()->payment_status);

        // Cancellation is not allowed again on a cancelled order; even if it
        // were, the listener must not create a second refund transaction.
        $this->assertSame(1, \App\Models\Transaction::where('order_id', $order->id)->where('type', 'refund')->count());
        $this->assertDatabaseHas('transactions', ['order_id' => $order->id, 'type' => 'refund']);
    }

    public function test_a_refund_moves_the_order_and_writes_a_refund_transaction(): void
    {
        $developer = User::factory()->create(['role' => UserRole::Developer]);
        $order = $this->makeOrder();
        $intent = $this->createIntent($order);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent['provider_intent_id'],
                'client_secret' => $intent['client_secret'],
            ])
            ->assertOk();

        $this->actingAs($developer)
            ->postJson("/api/payments/{$intent['provider_intent_id']}/refund")
            ->assertOk()
            ->assertJsonPath('data.status', 'refunded');

        $this->assertSame(PaymentStatus::Refunded, $order->fresh()->payment_status);
        $this->assertDatabaseHas('transactions', ['order_id' => $order->id, 'type' => 'refund']);
    }

    public function test_the_webhook_is_wired_but_disabled_for_the_simulated_driver(): void
    {
        $this->postJson('/api/payments/webhook')->assertStatus(503);
    }

    /**
     * @return array{provider_intent_id: string, client_secret: string}
     */
    private function createIntent(Order $order): array
    {
        $response = $this->actingAs($this->customer)
            ->postJson('/api/payments/intent', [
                'order_id' => $order->id,
                'idempotency_key' => 'key-'.$order->id,
            ])
            ->assertCreated();

        return [
            'provider_intent_id' => $response->json('data.provider_intent_id'),
            'client_secret' => $response->json('data.client_secret'),
        ];
    }

    private function makeOrder(string $paymentMethod = 'card'): Order
    {
        return Order::create([
            'order_number' => 'SP-TEST-'.fake()->unique()->numerify('####'),
            'customer_id' => $this->customer->id,
            'store_id' => $this->store->id,
            'status' => OrderStatus::Pending,
            'payment_status' => PaymentStatus::Pending,
            'payment_method' => $paymentMethod,
            'fulfilment_method' => 'pickup',
            'subtotal' => 100,
            'delivery_fee' => 0,
            'total' => 100,
        ]);
    }
}
