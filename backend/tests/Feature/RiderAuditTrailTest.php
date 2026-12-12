<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\StaffRole;
use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\Order;
use App\Models\Rider;
use App\Models\Store;
use App\Models\StoreStaff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

/**
 * Every rider-affecting action leaves an audit trail: the rider's own
 * availability toggles, and manager actions on the roster and dispatch.
 */
class RiderAuditTrailTest extends TestCase
{
    use RefreshDatabase;

    private Store $store;

    private User $manager;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->store = Store::create([
            'name' => 'Audit Store', 'slug' => 'audit-store', 'address' => '1 Audit Rd',
            'city' => 'Durban', 'province' => 'KZN', 'postal_code' => '4001',
            'phone' => '0310000022', 'latitude' => -29.8587, 'longitude' => 31.0218,
            'delivery_radius_km' => 50, 'is_active' => true,
        ]);

        $this->manager = User::factory()->create(['role' => UserRole::StoreManager]);
        StoreStaff::create(['user_id' => $this->manager->id, 'store_id' => $this->store->id, 'role' => StaffRole::StoreManager]);

        $this->customer = User::factory()->create(['role' => UserRole::Customer]);
    }

    private function makeRider(bool $approved = true): Rider
    {
        $user = User::factory()->create(['role' => UserRole::Rider, 'is_active' => true]);

        return Rider::create([
            'user_id' => $user->id,
            'store_id' => $this->store->id,
            'is_available' => true,
            'max_radius_km' => 50,
            'approved_at' => $approved ? now() : null,
        ]);
    }

    private function makeOrder(): Order
    {
        return Order::create([
            'order_number' => 'ORD-AU-'.strtoupper(Str::random(8)),
            'customer_id' => $this->customer->id,
            'store_id' => $this->store->id,
            'status' => OrderStatus::Confirmed,
            'payment_status' => PaymentStatus::Pending,
            'delivery_address' => '1 Test Street, Durban',
            'delivery_latitude' => -29.8587,
            'delivery_longitude' => 31.0218,
            'subtotal' => 50,
            'delivery_fee' => 0,
            'total' => 50,
        ]);
    }

    private function auditRow(string $action, string $entityType): ?AuditLog
    {
        return AuditLog::where('action', $action)->where('entity_type', $entityType)->latest('id')->first();
    }

    public function test_availability_toggle_is_audited_with_the_riders_own_user_id(): void
    {
        $rider = $this->makeRider();

        $this->actingAs($rider->user)->postJson('/api/rider/toggle-availability')->assertStatus(200);

        $row = $this->auditRow('unavailable', 'rider');
        $this->assertNotNull($row);
        $this->assertSame($rider->id, $row->entity_id);
        $this->assertSame($rider->user_id, $row->user_id);

        $this->actingAs($rider->user)->postJson('/api/rider/toggle-availability')->assertStatus(200);

        $row = $this->auditRow('available', 'rider');
        $this->assertNotNull($row);
        $this->assertSame($rider->user_id, $row->user_id);
    }

    public function test_approval_suspension_and_unsuspension_are_audited(): void
    {
        $rider = $this->makeRider(approved: false);

        $this->actingAs($this->manager)->postJson("/api/admin/riders/{$rider->id}/approve")->assertStatus(200);
        $approved = $this->auditRow('approved', 'rider');
        $this->assertNotNull($approved);
        $this->assertSame($rider->id, $approved->entity_id);
        $this->assertSame($this->manager->id, $approved->user_id);

        $this->actingAs($this->manager)->postJson("/api/admin/riders/{$rider->id}/suspend")->assertStatus(200);
        $suspended = $this->auditRow('suspended', 'rider');
        $this->assertNotNull($suspended);
        $this->assertSame($this->manager->id, $suspended->user_id);

        $this->actingAs($this->manager)->postJson("/api/admin/riders/{$rider->id}/unsuspend")->assertStatus(200);
        $unsuspended = $this->auditRow('unsuspended', 'rider');
        $this->assertNotNull($unsuspended);
        $this->assertSame($this->manager->id, $unsuspended->user_id);
    }

    public function test_store_assignment_is_audited(): void
    {
        $rider = $this->makeRider(approved: false);
        $rider->update(['store_id' => null]);

        $this->actingAs($this->manager)
            ->patchJson("/api/admin/riders/{$rider->id}", ['store_id' => $this->store->id])
            ->assertStatus(200);

        $row = $this->auditRow('store_assigned', 'rider');
        $this->assertNotNull($row);
        $this->assertSame($this->manager->id, $row->user_id);
        $this->assertSame($this->store->id, $row->metadata['store_id']);
    }

    public function test_manual_dispatch_and_reassign_are_audited(): void
    {
        $order = $this->makeOrder();
        $first = $this->makeRider();
        $second = $this->makeRider();

        $this->actingAs($this->manager)
            ->postJson("/api/store/orders/{$order->id}/dispatch", ['rider_id' => $first->id])
            ->assertStatus(200);

        $dispatch = $this->auditRow('manual_dispatch', 'order');
        $this->assertNotNull($dispatch);
        $this->assertSame($order->id, $dispatch->entity_id);
        $this->assertSame($this->manager->id, $dispatch->user_id);
        $this->assertSame($first->id, $dispatch->metadata['rider_id']);

        $this->actingAs($this->manager)
            ->postJson("/api/store/orders/{$order->id}/reassign", ['rider_id' => $second->id])
            ->assertStatus(200);

        $reassign = $this->auditRow('reassigned', 'order');
        $this->assertNotNull($reassign);
        $this->assertSame($this->manager->id, $reassign->user_id);
        $this->assertSame($second->id, $reassign->metadata['rider_id']);
        $this->assertSame($first->id, $reassign->metadata['from_rider_id']);
    }
}
