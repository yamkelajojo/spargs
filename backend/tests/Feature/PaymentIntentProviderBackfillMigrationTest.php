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
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PaymentIntentProviderBackfillMigrationTest extends TestCase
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

    public function test_migration_backfills_only_unambiguous_legacy_simulated_records(): void
    {
        $cardMeta = $this->makeLegacyRecord($this->makeOrder('card'), [
            'metadata' => ['payment_provider' => 'stripe', 'payment_driver' => 'simulated'],
        ]);
        $ozowMeta = $this->makeLegacyRecord($this->makeOrder('ozow'), [
            'metadata' => ['payment_provider' => 'ozow'],
        ]);
        $payfastOrderOnly = $this->makeLegacyRecord($this->makeOrder('payfast'));
        $payfastMatching = $this->makeLegacyRecord($this->makeOrder('payfast'), [
            'metadata' => ['payment_provider' => 'payfast'],
        ]);
        $conflict = $this->makeLegacyRecord($this->makeOrder('card'), [
            'metadata' => ['payment_provider' => 'ozow'],
        ]);
        $unknown = $this->makeLegacyRecord($this->makeOrder('cash_on_delivery'));
        $metadataOnly = $this->makeLegacyRecord($this->makeOrder('cash_on_delivery'), [
            'metadata' => ['payment_provider' => 'ozow'],
        ]);
        $canonical = $this->makeLegacyRecord($this->makeOrder('card'), [
            'provider' => 'payfast',
            'metadata' => ['payment_provider' => 'ozow'],
        ]);

        $migration = require database_path('migrations/2026_12_30_000001_backfill_payment_intent_providers.php');
        $migration->up();

        $this->assertSame('stripe', $this->rawProvider($cardMeta));
        $this->assertSame('ozow', $this->rawProvider($ozowMeta));
        $this->assertSame('payfast', $this->rawProvider($payfastOrderOnly));
        $this->assertSame('payfast', $this->rawProvider($payfastMatching));
        $this->assertSame('simulated', $this->rawProvider($conflict));
        $this->assertSame('simulated', $this->rawProvider($unknown));
        $this->assertSame('ozow', $this->rawProvider($metadataOnly));
        $this->assertSame('payfast', $this->rawProvider($canonical));
    }

    public function test_migration_sets_the_provider_column_default_to_stripe(): void
    {
        $migration = require database_path('migrations/2026_12_30_000001_backfill_payment_intent_providers.php');
        $migration->up();

        $order = $this->makeOrder('card');
        $id = DB::table('payment_intents')->insertGetId([
            'order_id' => $order->id,
            'provider_intent_id' => 'pi_sim_ok_default_'.$order->id,
            'client_secret' => 'secret',
            'amount_cents' => 10000,
            'idempotency_key' => 'default-key-'.$order->id,
            'metadata' => json_encode([]),
        ]);

        $this->assertSame('stripe', DB::table('payment_intents')->where('id', $id)->value('provider'));
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function makeLegacyRecord(Order $order, array $overrides = []): PaymentIntent
    {
        return PaymentIntent::create([
            'order_id' => $order->id,
            'provider' => 'simulated',
            'provider_intent_id' => 'pi_sim_ok_migration_'.$order->id,
            'client_secret' => 'pi_sim_ok_migration_secret_'.$order->id,
            'amount_cents' => 10000,
            'currency' => 'zar',
            'status' => 'requires_confirmation',
            'idempotency_key' => 'migration-key-'.$order->id,
            'metadata' => [],
            ...$overrides,
        ]);
    }

    private function rawProvider(PaymentIntent $intent): ?string
    {
        return DB::table('payment_intents')->where('id', $intent->id)->value('provider');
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
