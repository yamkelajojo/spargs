<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Order;
use App\Models\Rider;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * A self-registered rider is pending until a store approves them: they may log
 * in (so the app can explain the wait) but must never receive or claim work.
 */
class RiderApprovalTest extends TestCase
{
    use RefreshDatabase;

    private Store $store;

    private Rider $rider;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create(['role' => UserRole::Customer]);

        $this->store = Store::create([
            'name' => 'Approval Store', 'slug' => 'approval-store', 'address' => '1 Approval Rd',
            'city' => 'Durban', 'province' => 'KZN', 'postal_code' => '4001',
            'phone' => '0310000099', 'latitude' => -29.85, 'longitude' => 31.02,
            'delivery_radius_km' => 10, 'is_active' => true,
        ]);

        $riderUser = User::factory()->create(['role' => UserRole::Rider]);
        $this->rider = Rider::create([
            'user_id' => $riderUser->id,
            'store_id' => $this->store->id,
            'is_available' => true,
            'max_radius_km' => 10,
            'total_deliveries' => 0,
            'average_rating' => 0,
            'xp' => 0,
            'level' => 1,
            // approved_at intentionally left null: pending.
        ]);
    }

    private function createDispatchableOrder(): Order
    {
        return Order::create([
            'order_number' => 'ORD-AP-'.strtoupper(substr(uniqid(), -8)),
            'customer_id' => $this->customer->id,
            'store_id' => $this->store->id,
            'status' => OrderStatus::Retrying,
            'payment_status' => PaymentStatus::Pending,
            'subtotal' => 40.00,
            'delivery_fee' => 10.00,
            'total' => 50.00,
            'delivery_latitude' => -29.85,
            'delivery_longitude' => 31.02,
        ]);
    }

    public function test_pending_rider_cannot_claim_an_order(): void
    {
        $order = $this->createDispatchableOrder();

        $this->actingAs($this->rider->user)
            ->postJson("/api/rider/claim/{$order->id}")
            ->assertStatus(409);

        $this->assertNull($order->fresh()->rider_id);
        $this->assertSame('retrying', $order->fresh()->status->value);
    }

    public function test_pending_rider_cannot_list_available_orders(): void
    {
        $this->createDispatchableOrder();

        $this->actingAs($this->rider->user)
            ->getJson('/api/rider/available-orders')
            ->assertStatus(403);
    }

    public function test_pending_rider_profile_reports_pending_approval(): void
    {
        $this->actingAs($this->rider->user)
            ->getJson('/api/rider/profile')
            ->assertStatus(200)
            ->assertJsonPath('data.is_approved', false)
            ->assertJsonPath('data.approved_at', null)
            ->assertJsonPath('data.is_suspended', false);
    }

    public function test_approved_rider_can_claim_an_order(): void
    {
        $this->rider->update(['approved_at' => now()]);
        $order = $this->createDispatchableOrder();

        $this->actingAs($this->rider->user)
            ->postJson("/api/rider/claim/{$order->id}")
            ->assertStatus(200);

        $this->assertSame($this->rider->id, $order->fresh()->rider_id);
    }

    public function test_suspended_rider_cannot_claim_even_when_approved(): void
    {
        $this->rider->update(['approved_at' => now(), 'suspended_at' => now()]);
        $order = $this->createDispatchableOrder();

        $this->actingAs($this->rider->user)
            ->postJson("/api/rider/claim/{$order->id}")
            ->assertStatus(409);

        $this->assertNull($order->fresh()->rider_id);
    }
}
