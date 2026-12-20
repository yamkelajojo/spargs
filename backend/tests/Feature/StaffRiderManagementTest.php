<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Order;
use App\Models\Rider;
use App\Models\RiderLocation;
use App\Models\Store;
use App\Models\StoreStaff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Managers own their store's rider roster: they list it, approve applicants,
 * suspend/unsuspend and assign unassigned riders. They must never reach a
 * rider of another store; the developer remains chain-wide.
 */
class StaffRiderManagementTest extends TestCase
{
    use RefreshDatabase;

    private Store $storeA;

    private Store $storeB;

    private User $manager;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->storeA = $this->makeStore('Store A', 'store-a');
        $this->storeB = $this->makeStore('Store B', 'store-b');

        $this->manager = User::factory()->create(['role' => UserRole::StoreManager]);
        StoreStaff::create(['user_id' => $this->manager->id, 'store_id' => $this->storeA->id, 'role' => 'store_manager']);

        $this->customer = User::factory()->create(['role' => UserRole::Customer]);
    }

    private function makeStore(string $name, string $slug): Store
    {
        return Store::create([
            'name' => $name, 'slug' => $slug, 'address' => '1 Test Rd',
            'city' => 'Durban', 'province' => 'KZN', 'postal_code' => '4001',
            'phone' => '0310000000', 'latitude' => -29.85, 'longitude' => 31.02,
            'delivery_radius_km' => 10, 'is_active' => true,
        ]);
    }

    private function makeRider(?Store $store, bool $approved = true): Rider
    {
        $user = User::factory()->create(['role' => UserRole::Rider]);

        return Rider::create([
            'user_id' => $user->id,
            'store_id' => $store?->id,
            'is_available' => true,
            'max_radius_km' => 10,
            'approved_at' => $approved ? now() : null,
        ]);
    }

    private function makeOrder(Rider $rider, OrderStatus $status): Order
    {
        return Order::create([
            'order_number' => 'ORD-RM-'.strtoupper(substr(uniqid(), -8)),
            'customer_id' => $this->customer->id,
            'store_id' => $rider->store_id,
            'rider_id' => $rider->id,
            'status' => $status,
            'payment_status' => PaymentStatus::Paid,
            'subtotal' => 40.00,
            'delivery_fee' => 10.00,
            'total' => 50.00,
            'delivery_latitude' => -29.85,
            'delivery_longitude' => 31.02,
        ]);
    }

    public function test_store_manager_lists_own_store_and_unassigned_riders_only(): void
    {
        $ownRider = $this->makeRider($this->storeA);
        $unassigned = $this->makeRider(null, approved: false);
        $foreignRider = $this->makeRider($this->storeB);

        $response = $this->actingAs($this->manager)->getJson('/api/admin/riders')->assertStatus(200);

        $ids = collect($response->json('data'))->pluck('id');
        $this->assertTrue($ids->contains($ownRider->id));
        $this->assertTrue($ids->contains($unassigned->id));
        $this->assertFalse($ids->contains($foreignRider->id));
    }

    public function test_developer_lists_riders_chain_wide_and_can_filter_by_store(): void
    {
        $developer = User::factory()->create(['role' => UserRole::Developer]);
        $riderA = $this->makeRider($this->storeA);
        $riderB = $this->makeRider($this->storeB);

        $all = $this->actingAs($developer)->getJson('/api/admin/riders')->assertStatus(200);
        $ids = collect($all->json('data'))->pluck('id');
        $this->assertTrue($ids->contains($riderA->id));
        $this->assertTrue($ids->contains($riderB->id));

        $filtered = $this->actingAs($developer)->getJson('/api/admin/riders?store_id='.$this->storeB->id)->assertStatus(200);
        $filteredIds = collect($filtered->json('data'))->pluck('id');
        $this->assertFalse($filteredIds->contains($riderA->id));
        $this->assertTrue($filteredIds->contains($riderB->id));
    }

    public function test_store_manager_approves_pending_rider_of_own_store(): void
    {
        $rider = $this->makeRider($this->storeA, approved: false);

        $this->actingAs($this->manager)
            ->postJson("/api/admin/riders/{$rider->id}/approve")
            ->assertStatus(200)
            ->assertJsonPath('data.is_approved', true);

        $this->assertNotNull($rider->fresh()->approved_at);
    }

    public function test_store_manager_cannot_approve_rider_of_another_store(): void
    {
        $rider = $this->makeRider($this->storeB, approved: false);

        $this->actingAs($this->manager)
            ->postJson("/api/admin/riders/{$rider->id}/approve")
            ->assertStatus(403);

        $this->assertNull($rider->fresh()->approved_at);
    }

    public function test_store_manager_assigns_unassigned_rider_to_own_store_without_touching_foreign_riders(): void
    {
        $unassigned = $this->makeRider(null, approved: false);
        $foreign = $this->makeRider($this->storeB);

        $this->actingAs($this->manager)
            ->patchJson("/api/admin/riders/{$unassigned->id}", ['store_id' => $this->storeA->id])
            ->assertStatus(200);

        $this->assertSame($this->storeA->id, $unassigned->fresh()->store_id);

        $this->actingAs($this->manager)
            ->patchJson("/api/admin/riders/{$foreign->id}", ['store_id' => $this->storeA->id])
            ->assertStatus(403);

        $this->assertSame($this->storeB->id, $foreign->fresh()->store_id);
    }

    public function test_store_manager_cannot_move_rider_to_another_store(): void
    {
        $rider = $this->makeRider($this->storeA);

        $this->actingAs($this->manager)
            ->patchJson("/api/admin/riders/{$rider->id}", ['store_id' => $this->storeB->id])
            ->assertStatus(403);

        $this->assertSame($this->storeA->id, $rider->fresh()->store_id);
    }

    public function test_store_manager_suspends_and_unsuspends_own_rider(): void
    {
        $rider = $this->makeRider($this->storeA);

        $this->actingAs($this->manager)
            ->postJson("/api/admin/riders/{$rider->id}/suspend")
            ->assertStatus(200);

        $this->assertNotNull($rider->fresh()->suspended_at);

        $this->actingAs($this->manager)
            ->postJson("/api/admin/riders/{$rider->id}/unsuspend")
            ->assertStatus(200);

        $this->assertNull($rider->fresh()->suspended_at);
    }

    public function test_store_manager_cannot_suspend_rider_of_another_store(): void
    {
        $rider = $this->makeRider($this->storeB);

        $this->actingAs($this->manager)
            ->postJson("/api/admin/riders/{$rider->id}/suspend")
            ->assertStatus(403);

        $this->assertNull($rider->fresh()->suspended_at);
    }

    public function test_show_returns_rider_detail_with_last_location_and_paginated_history(): void
    {
        $rider = $this->makeRider($this->storeA);
        $this->makeOrder($rider, OrderStatus::Delivered);
        $this->makeOrder($rider, OrderStatus::OutForDelivery);
        RiderLocation::create([
            'rider_id' => $rider->id,
            'latitude' => -29.86,
            'longitude' => 31.03,
            'accuracy' => 5,
            'recorded_at' => now()->subMinutes(3),
        ]);

        $response = $this->actingAs($this->manager)
            ->getJson("/api/admin/riders/{$rider->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.user.id', $rider->user_id)
            ->assertJsonPath('data.last_location.latitude', '-29.8600000');

        $this->assertCount(1, $response->json('data.active_deliveries'));
        $this->assertSame(1, $response->json('data.history.total'));

        $this->actingAs($this->manager)
            ->getJson("/api/admin/riders/{$rider->id}")
            ->assertJsonMissingPath('data.banking_details');
    }

    public function test_show_is_forbidden_for_another_stores_rider(): void
    {
        $rider = $this->makeRider($this->storeB);

        $this->actingAs($this->manager)
            ->getJson("/api/admin/riders/{$rider->id}")
            ->assertStatus(403);
    }

    public function test_show_allows_an_unassigned_rider_so_they_can_be_assigned(): void
    {
        $rider = $this->makeRider(null, approved: false);

        $this->actingAs($this->manager)
            ->getJson("/api/admin/riders/{$rider->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.store_id', null);
    }

    public function test_riders_endpoints_reject_customer_role(): void
    {
        $this->actingAs($this->customer)
            ->getJson('/api/admin/riders')
            ->assertStatus(403);
    }
}
