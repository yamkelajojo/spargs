<?php

namespace Tests\Feature;

use App\Enums\StaffRole;
use App\Models\Store;
use App\Models\StoreStaff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Only customers buy. Staff accounts can browse the storefront, but placing an
 * order from any client must be refused before validation runs.
 */
class StaffPurchaseGuardTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(string $role, string $email): User
    {
        return User::create([
            'name' => ucfirst(str_replace('_', ' ', $role)),
            'email' => $email,
            'password' => bcrypt('password'),
            'role' => $role,
            'is_active' => true,
        ]);
    }

    public function test_store_manager_cannot_place_a_customer_order(): void
    {
        $store = Store::create([
            'name' => 'Guard Store', 'slug' => 'guard-store', 'address' => '1 Road', 'city' => 'Kokstad',
            'province' => 'KZN', 'postal_code' => '4700', 'phone' => '0390000009',
            'latitude' => -30.5472, 'longitude' => 29.4244, 'delivery_radius_km' => 10, 'is_active' => true,
        ]);

        $manager = $this->makeUser('store_manager', 'guard-manager@example.com');
        StoreStaff::create([
            'user_id' => $manager->id,
            'store_id' => $store->id,
            'role' => StaffRole::StoreManager->value,
        ]);

        $this->actingAs($manager)
            ->postJson('/api/orders', [])
            ->assertForbidden();
    }

    public function test_developer_cannot_place_a_customer_order(): void
    {
        $developer = $this->makeUser('developer', 'guard-developer@example.com');

        $this->actingAs($developer)
            ->postJson('/api/orders', [])
            ->assertForbidden();
    }

    public function test_customer_still_reaches_order_validation(): void
    {
        $customer = $this->makeUser('customer', 'guard-customer@example.com');

        $this->actingAs($customer)
            ->postJson('/api/orders', [])
            ->assertStatus(422);
    }
}
