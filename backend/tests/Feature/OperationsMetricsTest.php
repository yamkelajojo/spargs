<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Operations HUD counters: they must describe the store's state right now.
 * "Delivered today" is about the delivery, not about when the order was made.
 */
class OperationsMetricsTest extends TestCase
{
    use RefreshDatabase;

    private Store $store;

    private User $developer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->store = Store::create([
            'name' => 'Metrics Store', 'slug' => 'metrics-store', 'address' => '1 Road', 'city' => 'Kokstad',
            'province' => 'KZN', 'postal_code' => '4700', 'phone' => '0390000002',
            'latitude' => -30.5472, 'longitude' => 29.4244, 'delivery_radius_km' => 10, 'is_active' => true,
        ]);

        $this->developer = User::create([
            'name' => 'Dev', 'email' => 'metrics-dev@example.com', 'password' => bcrypt('password'),
            'role' => 'developer', 'is_active' => true,
        ]);
    }

    private function makeOrder(string $number, string $status, $createdAt, $updatedAt): Order
    {
        return Order::create([
            'order_number' => $number,
            'customer_id' => $this->developer->id,
            'store_id' => $this->store->id,
            'status' => $status,
            'payment_status' => 'pending',
            'subtotal' => 10,
            'delivery_fee' => 0,
            'total' => 10,
            'created_at' => $createdAt,
            'updated_at' => $updatedAt,
        ]);
    }

    public function test_delivered_today_counts_deliveries_made_today_not_orders_created_today(): void
    {
        // The seeded-data shape: made days ago, delivered today.
        $deliveredAt = now('Africa/Johannesburg')->startOfDay()->addHours(2);
        $this->makeOrder('MET-1', 'delivered', now()->subDays(5), $deliveredAt->copy()->utc());

        // Created today, still in progress: not a delivery.
        $this->makeOrder('MET-2', 'preparing', now(), now());

        // Delivered yesterday: outside the window.
        $this->makeOrder('MET-3', 'delivered', now()->subDays(10), now()->subDay());

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/metrics?store_id={$this->store->id}")
            ->assertOk()
            ->json();

        $this->assertSame(1, $json['delivered_today']);
    }

    public function test_active_deliveries_counts_orders_actually_with_a_rider_on_the_road(): void
    {
        $riderUser = User::create([
            'name' => 'Rider One', 'email' => 'metrics-rider@example.com', 'password' => bcrypt('password'),
            'role' => 'rider', 'is_active' => true,
        ]);
        $rider = \App\Models\Rider::create([
            'user_id' => $riderUser->id, 'store_id' => $this->store->id, 'is_available' => true, 'max_radius_km' => 30,
        ]);

        // On the road with a rider: a real delivery.
        $this->makeOrder('MET-R1', 'out_for_delivery', now()->subMinutes(30), now()->subMinutes(10))
            ->forceFill(['rider_id' => $rider->id])->save();

        // Riderless backlog is not a delivery, whatever its status.
        $this->makeOrder('MET-R2', 'out_for_delivery', now()->subMinutes(30), now()->subMinutes(10));
        $this->makeOrder('MET-R3', 'confirmed', now()->subMinutes(30), now()->subMinutes(10));

        // A rider shopping, not yet on the road, is not an active delivery.
        $this->makeOrder('MET-R4', 'preparing', now()->subMinutes(30), now()->subMinutes(10))
            ->forceFill(['rider_id' => $rider->id])->save();

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/metrics?store_id={$this->store->id}")
            ->assertOk()
            ->json();

        $this->assertSame(1, $json['active_deliveries']);
    }
}
