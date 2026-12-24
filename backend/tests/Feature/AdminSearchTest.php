<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Rider;
use App\Models\Special;
use App\Models\Store;
use App\Models\StoreStaff;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Admin palette search: one endpoint, role-scoped groups. Staff only ever
 * see their own store's orders/riders; the developer sees the chain.
 */
class AdminSearchTest extends TestCase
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

        $this->customer = User::factory()->create([
            'role' => UserRole::Customer, 'name' => 'Nandi Mokoena', 'email' => 'nandi@example.com',
        ]);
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

    private function makeOrder(Store $store, string $number): Order
    {
        return Order::create([
            'order_number' => $number,
            'customer_id' => $this->customer->id,
            'store_id' => $store->id,
            'status' => OrderStatus::Delivered,
            'payment_status' => PaymentStatus::Paid,
            'subtotal' => 40.00, 'delivery_fee' => 10.00, 'total' => 50.00,
            'delivery_latitude' => -29.85, 'delivery_longitude' => 31.02,
        ]);
    }

    private function makeProduct(string $name, string $slug, array $extra = []): Product
    {
        $category = Category::firstOrCreate(['slug' => 'bakery'], ['name' => 'Bakery']);

        return Product::create(array_merge([
            'category_id' => $category->id, 'name' => $name, 'slug' => $slug,
            'unit' => 'each', 'price' => 19.99, 'is_active' => true,
        ], $extra));
    }

    public function test_manager_searches_only_their_store_orders(): void
    {
        $this->makeOrder($this->storeA, 'ORD-AAA-1001');
        $this->makeOrder($this->storeB, 'ORD-BBB-2002');

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=ORD')
            ->assertOk()
            ->json('data');

        $this->assertSame(['ORD-AAA-1001'], collect($json['orders']['items'])->pluck('order_number')->all());
    }

    public function test_order_search_matches_customer_name(): void
    {
        $this->makeOrder($this->storeA, 'ORD-AAA-1001');

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=nandi')
            ->assertOk()
            ->json('data');

        $this->assertSame(1, $json['orders']['total']);
        $this->assertSame('Nandi Mokoena', $json['orders']['items'][0]['customer_name']);
    }

    public function test_product_results_include_the_orders_it_appears_in(): void
    {
        $product = $this->makeProduct('Heritage Tee', 'heritage-tee');
        $order = $this->makeOrder($this->storeA, 'ORD-AAA-1001');
        OrderItem::create([
            'order_id' => $order->id, 'product_id' => $product->id,
            'product_name' => $product->name, 'quantity' => 1, 'unit_price' => 19.99, 'total_price' => 19.99,
            'product_snapshot' => ['name' => $product->name, 'unit' => $product->unit, 'slug' => $product->slug],
        ]);

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=heritage')
            ->assertOk()
            ->json('data');

        $this->assertSame('Heritage Tee', $json['products']['items'][0]['name']);
        $this->assertSame('ORD-AAA-1001', $json['products']['items'][0]['orders'][0]['order_number']);
    }

    public function test_product_search_matches_name_slug_and_description(): void
    {
        $this->makeProduct('Heritage Tee', 'heritage-tee');
        $this->makeProduct('Daily Chino', 'daily-chino', ['description' => 'The comfiest heritage cut.']);

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=heritage')
            ->assertOk()
            ->json('data');

        $this->assertSame(2, $json['products']['total']);
    }

    public function test_wildcard_characters_are_matched_literally(): void
    {
        $this->makeProduct('100% Cotton Tee', 'cotton-tee');
        $this->makeProduct('Plain Tee', 'plain-tee');

        $percent = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=' . urlencode('100%'))
            ->assertOk()
            ->json('data');
        $this->assertSame(1, $percent['products']['total']);

        $this->makeProduct('Navy_Tee', 'navy-tee');
        $this->makeProduct('NavyXTee', 'navy-x-tee');

        $underscore = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=' . urlencode('y_t'))
            ->assertOk()
            ->json('data');
        $this->assertSame(['Navy_Tee'], collect($underscore['products']['items'])->pluck('name')->all());
    }

    public function test_query_shorter_than_two_characters_is_rejected(): void
    {
        $this->actingAs($this->manager)->getJson('/api/admin/search?q=a')->assertStatus(422);
    }

    public function test_developer_searches_all_stores(): void
    {
        $developer = User::factory()->create(['role' => UserRole::Developer]);
        $this->makeOrder($this->storeA, 'ORD-AAA-1001');
        $this->makeOrder($this->storeB, 'ORD-BBB-2002');

        $json = $this->actingAs($developer)
            ->getJson('/api/admin/search?q=ORD')
            ->assertOk()
            ->json('data');

        $this->assertSame(2, $json['orders']['total']);
    }

    private function makeRider(?Store $store): Rider
    {
        $user = User::factory()->create(['role' => UserRole::Rider, 'name' => 'Thabo Rider']);

        return Rider::create([
            'user_id' => $user->id, 'store_id' => $store?->id,
            'is_available' => true, 'max_radius_km' => 10, 'approved_at' => now(),
        ]);
    }

    private function makeSpecial(Store $store, string $title, string $slug): Special
    {
        return Special::create([
            'title' => $title, 'slug' => $slug, 'store_id' => $store->id,
            'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true,
        ]);
    }

    public function test_manager_sees_riders_of_own_store_and_unassigned_only(): void
    {
        $own = $this->makeRider($this->storeA);
        $unassigned = $this->makeRider(null);
        $foreign = $this->makeRider($this->storeB);

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=thabo')
            ->assertOk()
            ->json('data');

        $ids = collect($json['riders']['items'])->pluck('id');
        $this->assertTrue($ids->contains($own->id));
        $this->assertTrue($ids->contains($unassigned->id));
        $this->assertFalse($ids->contains($foreign->id));
    }

    public function test_manager_does_not_get_people_or_stores_groups(): void
    {
        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=store')
            ->assertOk()
            ->json('data');

        $this->assertSame(0, $json['people']['total']);
        $this->assertSame(0, $json['stores']['total']);
        $this->assertArrayHasKey('specials', $json);
    }

    public function test_logistics_officer_does_not_get_specials(): void
    {
        $officer = User::factory()->create(['role' => UserRole::LogisticsOfficer]);
        StoreStaff::create(['user_id' => $officer->id, 'store_id' => $this->storeA->id, 'role' => 'logistics_officer']);

        $json = $this->actingAs($officer)
            ->getJson('/api/admin/search?q=an')
            ->assertOk()
            ->json('data');

        $this->assertSame(0, $json['specials']['total']);
        $this->assertSame(0, $json['stores']['total']);
    }

    public function test_manager_sees_only_their_store_specials(): void
    {
        $this->makeSpecial($this->storeA, 'Own Store Sale', 'own-store-sale');
        $this->makeSpecial($this->storeB, 'Other Store Sale', 'other-store-sale');

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=sale')
            ->assertOk()
            ->json('data');

        $this->assertSame(['Own Store Sale'], collect($json['specials']['items'])->pluck('title')->all());
    }

    public function test_store_staff_manager_sees_specials_even_with_a_customer_account_role(): void
    {
        // Hiring writes only store_staff; the account role can stay customer.
        $hired = User::factory()->create(['role' => UserRole::Customer]);
        StoreStaff::create(['user_id' => $hired->id, 'store_id' => $this->storeA->id, 'role' => 'store_manager']);
        $this->makeSpecial($this->storeA, 'Hired Manager Sale', 'hired-manager-sale');

        $json = $this->actingAs($hired)
            ->getJson('/api/admin/search?q=sale')
            ->assertOk()
            ->json('data');

        $this->assertSame(['Hired Manager Sale'], collect($json['specials']['items'])->pluck('title')->all());
    }

    public function test_developer_gets_people_specials_and_stores(): void
    {
        $developer = User::factory()->create(['role' => UserRole::Developer]);
        $this->makeSpecial($this->storeA, 'Winter Warmers', 'winter-warmers');

        $specials = $this->actingAs($developer)
            ->getJson('/api/admin/search?q=win')
            ->assertOk()
            ->json('data');
        $this->assertGreaterThanOrEqual(1, $specials['specials']['total']);

        $people = $this->actingAs($developer)
            ->getJson('/api/admin/search?q=nandi')
            ->assertOk()
            ->json('data');
        $this->assertGreaterThanOrEqual(1, $people['people']['total']);

        $stores = $this->actingAs($developer)
            ->getJson('/api/admin/search?q=store')
            ->assertOk()
            ->json('data');
        $this->assertGreaterThanOrEqual(2, $stores['stores']['total']);
    }

    public function test_groups_are_capped_at_five_with_a_total(): void
    {
        foreach (range(1, 7) as $i) {
            $this->makeProduct("Cap Tee {$i}", "cap-tee-{$i}");
        }

        $json = $this->actingAs($this->manager)
            ->getJson('/api/admin/search?q=' . urlencode('cap tee'))
            ->assertOk()
            ->json('data');

        $this->assertCount(5, $json['products']['items']);
        $this->assertSame(7, $json['products']['total']);
    }
}
