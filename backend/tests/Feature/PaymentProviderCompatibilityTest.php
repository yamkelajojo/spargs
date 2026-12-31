<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Order;
use App\Models\PaymentIntent;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentProviderCompatibilityTest extends TestCase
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

    public function test_legacy_simulated_provider_resolves_from_metadata_for_api_reads_and_replays(): void
    {
        $order = $this->makeOrder('ozow');
        $intent = $this->makeLegacyIntent($order, [
            'provider_intent_id' => 'pi_sim_ok_legacy_meta_'.$order->id,
            'idempotency_key' => 'legacy-meta-key-'.$order->id,
            'metadata' => ['payment_provider' => 'ozow', 'payment_driver' => 'simulated'],
        ]);

        $this->assertDatabaseHas('payment_intents', ['id' => $intent->id, 'provider' => 'simulated']);

        $this->actingAs($this->customer)
            ->getJson('/api/payments/'.$intent->provider_intent_id)
            ->assertOk()
            ->assertJsonPath('data.provider', 'ozow');

        $this->actingAs($this->customer)
            ->postJson('/api/payments/intent', [
                'order_id' => $order->id,
                'idempotency_key' => $intent->idempotency_key,
            ])
            ->assertCreated()
            ->assertJsonPath('data.provider', 'ozow')
            ->assertJsonPath('data.provider_intent_id', $intent->provider_intent_id);

        $this->assertDatabaseHas('payment_intents', ['id' => $intent->id, 'provider' => 'simulated']);
    }

    public function test_legacy_simulated_live_intent_is_reused_on_retry_and_resolves_from_the_order(): void
    {
        $order = $this->makeOrder('card');
        $intent = $this->makeLegacyIntent($order, [
            'provider_intent_id' => 'pi_sim_ok_legacy_retry_'.$order->id,
            'idempotency_key' => 'legacy-retry-key-'.$order->id,
            'metadata' => ['order_id' => (string) $order->id],
        ]);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/intent', [
                'order_id' => $order->id,
                'idempotency_key' => 'new-retry-key-'.$order->id,
            ])
            ->assertCreated()
            ->assertJsonPath('data.provider', 'stripe')
            ->assertJsonPath('data.provider_intent_id', $intent->provider_intent_id);

        $this->assertDatabaseCount('payment_intents', 1);
        $this->assertDatabaseHas('payment_intents', ['id' => $intent->id, 'provider' => 'simulated']);
    }

    public function test_legacy_simulated_intent_confirms_and_refunds_with_the_order_provider(): void
    {
        $developer = User::factory()->create(['role' => UserRole::Developer]);
        $order = $this->makeOrder('card');
        $intent = $this->makeLegacyIntent($order, [
            'provider_intent_id' => 'pi_sim_ok_legacy_lifecycle_'.$order->id,
            'idempotency_key' => 'legacy-lifecycle-key-'.$order->id,
            'metadata' => [],
        ]);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent->provider_intent_id,
                'client_secret' => $intent->client_secret,
            ])
            ->assertOk()
            ->assertJsonPath('data.provider', 'stripe')
            ->assertJsonPath('data.status', 'succeeded');

        $this->assertSame(PaymentStatus::Paid, $order->fresh()->payment_status);

        $this->actingAs($developer)
            ->postJson('/api/payments/'.$intent->provider_intent_id.'/refund')
            ->assertOk()
            ->assertJsonPath('data.provider', 'stripe')
            ->assertJsonPath('data.status', 'refunded');

        $this->assertSame(PaymentStatus::Refunded, $order->fresh()->payment_status);
        $this->assertDatabaseHas('transactions', ['order_id' => $order->id, 'type' => 'refund']);
        $this->assertDatabaseHas('payment_intents', ['id' => $intent->id, 'provider' => 'simulated']);
    }

    public function test_legacy_simulated_provider_is_not_relabelled_when_evidence_conflicts_or_is_unknown(): void
    {
        $conflictOrder = $this->makeOrder('card');
        $conflict = $this->makeLegacyIntent($conflictOrder, [
            'provider_intent_id' => 'pi_sim_ok_legacy_conflict_'.$conflictOrder->id,
            'idempotency_key' => 'legacy-conflict-key-'.$conflictOrder->id,
            'metadata' => ['payment_provider' => 'ozow'],
        ]);

        $this->assertSame('simulated', $conflict->fresh()->resolvedProvider());
        $this->actingAs($this->customer)
            ->getJson('/api/payments/'.$conflict->provider_intent_id)
            ->assertOk()
            ->assertJsonPath('data.provider', 'simulated');

        $unknownOrder = $this->makeOrder('cash_on_delivery');
        $unknown = $this->makeLegacyIntent($unknownOrder, [
            'provider_intent_id' => 'pi_sim_ok_legacy_unknown_'.$unknownOrder->id,
            'idempotency_key' => 'legacy-unknown-key-'.$unknownOrder->id,
            'metadata' => ['payment_provider' => 'unknown-brand'],
        ]);

        $this->assertSame('simulated', $unknown->fresh()->resolvedProvider());
        $this->actingAs($this->customer)
            ->getJson('/api/payments/'.$unknown->provider_intent_id)
            ->assertOk()
            ->assertJsonPath('data.provider', 'simulated');
    }

    public function test_canonical_provider_is_never_overridden_by_metadata_or_order_fallback(): void
    {
        $order = $this->makeOrder('ozow');
        $intent = $this->makeLegacyIntent($order, [
            'provider' => 'payfast',
            'provider_intent_id' => 'pi_sim_payfast_ok_legacy_canonical_'.$order->id,
            'idempotency_key' => 'legacy-canonical-key-'.$order->id,
            'metadata' => ['payment_provider' => 'ozow'],
        ]);

        $this->assertSame('payfast', $intent->fresh()->resolvedProvider());
        $this->actingAs($this->customer)
            ->getJson('/api/payments/'.$intent->provider_intent_id)
            ->assertOk()
            ->assertJsonPath('data.provider', 'payfast');
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function makeLegacyIntent(Order $order, array $overrides = []): PaymentIntent
    {
        return PaymentIntent::create([
            'order_id' => $order->id,
            'provider' => 'simulated',
            'provider_intent_id' => 'pi_sim_ok_legacy_'.$order->id,
            'client_secret' => 'pi_sim_ok_legacy_secret_'.$order->id,
            'amount_cents' => 10000,
            'currency' => 'zar',
            'status' => 'requires_confirmation',
            'idempotency_key' => 'legacy-key-'.$order->id,
            'metadata' => [],
            ...$overrides,
        ]);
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

    public function test_customer_can_view_own_payment_intent_including_client_secret(): void
    {
        $order = $this->makeOrder('card');
        $intent = $this->makeLegacyIntent($order, [
            'provider_intent_id' => 'pi_sim_ok_customer_view_'.$order->id,
            'idempotency_key' => 'customer-view-key-'.$order->id,
            'metadata' => ['payment_provider' => 'stripe'],
        ]);

        $this->actingAs($this->customer)
            ->getJson('/api/payments/'.$intent->provider_intent_id)
            ->assertOk()
            ->assertJsonPath('data.provider_intent_id', $intent->provider_intent_id)
            ->assertJsonPath('data.client_secret', $intent->client_secret)
            ->assertJsonPath('data.provider', 'stripe');
    }

    public function test_assigned_rider_can_view_payment_intent_without_client_secret(): void
    {
        $riderUser = User::factory()->create(['role' => UserRole::Rider]);
        $rider = \App\Models\Rider::create([
            'user_id' => $riderUser->id,
            'store_id' => $this->store->id,
            'is_available' => true,
            'vehicle_type' => 'motorbike',
            'max_radius_km' => 10,
            'approved_at' => now(),
        ]);

        $order = $this->makeOrder('card');
        $order->forceFill(['rider_id' => $rider->id, 'status' => OrderStatus::OutForDelivery])->save();

        $intent = $this->makeLegacyIntent($order, [
            'provider_intent_id' => 'pi_sim_ok_rider_view_'.$order->id,
            'idempotency_key' => 'rider-view-key-'.$order->id,
            'metadata' => ['payment_provider' => 'stripe'],
        ]);

        $this->actingAs($riderUser)
            ->getJson('/api/payments/'.$intent->provider_intent_id)
            ->assertOk()
            ->assertJsonPath('data.provider_intent_id', $intent->provider_intent_id)
            ->assertJsonMissingPath('data.client_secret')
            ->assertJsonPath('data.provider', 'stripe');
    }

    public function test_unassigned_rider_cannot_view_payment_intent(): void
    {
        $otherRiderUser = User::factory()->create(['role' => UserRole::Rider]);
        \App\Models\Rider::create([
            'user_id' => $otherRiderUser->id,
            'store_id' => $this->store->id,
            'is_available' => true,
            'vehicle_type' => 'motorbike',
            'max_radius_km' => 10,
            'approved_at' => now(),
        ]);

        $order = $this->makeOrder('card');
        $intent = $this->makeLegacyIntent($order, [
            'provider_intent_id' => 'pi_sim_ok_unassigned_rider_'.$order->id,
            'idempotency_key' => 'unassigned-rider-key-'.$order->id,
            'metadata' => ['payment_provider' => 'stripe'],
        ]);

        $this->actingAs($otherRiderUser)
            ->getJson('/api/payments/'.$intent->provider_intent_id)
            ->assertStatus(403);
    }

    public function test_unrelated_customer_cannot_view_payment_intent(): void
    {
        $intruder = User::factory()->create(['role' => UserRole::Customer]);
        $order = $this->makeOrder('card');
        $intent = $this->makeLegacyIntent($order, [
            'provider_intent_id' => 'pi_sim_ok_intruder_'.$order->id,
            'idempotency_key' => 'intruder-key-'.$order->id,
            'metadata' => ['payment_provider' => 'stripe'],
        ]);

        $this->actingAs($intruder)
            ->getJson('/api/payments/'.$intent->provider_intent_id)
            ->assertStatus(403);
    }
}
