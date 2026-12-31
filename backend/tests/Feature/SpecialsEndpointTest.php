<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;
use App\Models\Special;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SpecialsEndpointTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_lists_only_active_specials_within_their_window(): void
    {
        $store = Store::create([
            'name' => 'Store', 'slug' => 'store-1', 'address' => 'a', 'city' => 'Durban',
            'province' => 'KZN', 'postal_code' => '4001', 'phone' => '0310000000',
            'latitude' => -29.85, 'longitude' => 31.02, 'delivery_radius_km' => 10,
            'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Beverages', 'slug' => 'beverages']);
        $product = Product::create([
            'category_id' => $category->id, 'name' => 'Cola', 'slug' => 'cola', 'unit' => 'each',
            'price' => 20.00, 'is_active' => true,
        ]);
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $product->id, 'is_available' => true]);

        $active = Special::create(['title' => 'Live Deal', 'slug' => 'live', 'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true]);
        // A live offer must still have at least one sellable product to appear.
        $active->products()->attach($product->id);
        Special::create(['title' => 'Future', 'slug' => 'future', 'start_date' => now()->addWeek(), 'end_date' => now()->addWeeks(2), 'is_active' => true]);
        Special::create(['title' => 'Expired', 'slug' => 'expired', 'start_date' => now()->subWeeks(2), 'end_date' => now()->subWeek(), 'is_active' => true]);
        Special::create(['title' => 'Disabled', 'slug' => 'disabled', 'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => false]);

        $response = $this->getJson('/api/specials');

        $response->assertStatus(200);
        $titles = collect($response->json('data'))->pluck('title')->all();
        $this->assertSame([$active->title], $titles);
    }

    public function test_products_carry_availability_and_effective_price(): void
    {
        $user = User::create([
            'name' => 'C', 'email' => 'specials@example.com', 'password' => Hash::make('password'),
            'role' => UserRole::Customer, 'is_active' => true,
        ]);

        $store = Store::create([
            'name' => 'Store', 'slug' => 'store-1', 'address' => 'a', 'city' => 'Durban',
            'province' => 'KZN', 'postal_code' => '4001', 'phone' => '0310000000',
            'latitude' => -29.85, 'longitude' => 31.02, 'delivery_radius_km' => 10,
            'is_active' => true,
        ]);

        $category = Category::create(['name' => 'Beverages', 'slug' => 'beverages']);
        $product = Product::create([
            'category_id' => $category->id, 'name' => 'Cola', 'slug' => 'cola', 'unit' => 'each',
            'price' => 20.00, 'is_active' => true,
        ]);
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $product->id, 'is_available' => true]);

        $special = Special::create(['title' => 'Cola Week', 'slug' => 'cola-week', 'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true]);
        // Attach at a special price of R15 via the pivot.
        $special->products()->attach($product->id, ['special_price' => 15.00]);

        $response = $this->actingAs($user)
            ->getJson('/api/specials')
            ->assertStatus(200)
            ->assertJsonStructure(['data' => [['products' => [['effective_price', 'stores', 'category']]]]])
            ->assertJsonPath('data.0.products.0.effective_price', 15)
            ->assertJsonPath('data.0.products.0.stores.0.id', $store->id)
            ->assertJsonPath('data.0.products.0.stores.0.is_available', true);

        $this->assertEqualsWithDelta(15.0, $response->json('data.0.products.0.effective_price'), 0.001);
    }

    public function test_inactive_products_are_hidden_from_specials(): void
    {
        $store = Store::create([
            'name' => 'Store', 'slug' => 'store-2', 'address' => 'a', 'city' => 'Durban',
            'province' => 'KZN', 'postal_code' => '4001', 'phone' => '0310000000',
            'latitude' => -29.85, 'longitude' => 31.02, 'delivery_radius_km' => 10,
            'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Beverages', 'slug' => 'beverages']);
        $live = Product::create(['category_id' => $category->id, 'name' => 'Live', 'slug' => 'live', 'unit' => 'each', 'price' => 10.00, 'is_active' => true]);
        Product::create(['category_id' => $category->id, 'name' => 'Ghost', 'slug' => 'ghost', 'unit' => 'each', 'price' => 10.00, 'is_active' => false]);

        // Only sellable products (active + in-stock in a store) appear on a sale.
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $live->id, 'is_available' => true]);
        $ghost = Product::where('slug', 'ghost')->first();
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $ghost->id, 'is_available' => true]);

        $special = Special::create(['title' => 'Mix', 'slug' => 'mix', 'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true]);
        $special->products()->attach([
            $live->id => ['special_price' => 8.00],
            $ghost->id => ['special_price' => 9.00],
        ]);

        $products = $this->getJson('/api/specials')
            ->assertStatus(200)
            ->json('data.0.products');

        $this->assertCount(1, $products);
        $this->assertSame('Live', $products[0]['name']);
        $this->assertArrayHasKey('stores', $products[0]);
    }

    public function test_index_shows_all_sales_in_each_store(): void
    {
        $storeA = Store::create([
            'name' => 'Store A', 'slug' => 'store-a', 'address' => 'a', 'city' => 'Durban',
            'province' => 'KZN', 'postal_code' => '4001', 'phone' => '0310000000',
            'latitude' => -29.85, 'longitude' => 31.02, 'delivery_radius_km' => 10,
            'is_active' => true,
        ]);
        $storeB = Store::create([
            'name' => 'Store B', 'slug' => 'store-b', 'address' => 'b', 'city' => 'Pretoria',
            'province' => 'GP', 'postal_code' => '0001', 'phone' => '0120000000',
            'latitude' => -25.7, 'longitude' => 28.2, 'delivery_radius_km' => 10,
            'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Beverages', 'slug' => 'beverages']);
        $product = Product::create([
            'category_id' => $category->id, 'name' => 'Cola', 'slug' => 'cola', 'unit' => 'each', 'price' => 20.00, 'is_active' => true,
        ]);
        StoreProduct::create(['store_id' => $storeA->id, 'product_id' => $product->id, 'is_available' => true]);
        StoreProduct::create(['store_id' => $storeB->id, 'product_id' => $product->id, 'is_available' => true]);

        // Store A sale + chain-wide sale + Store B sale, all live and sellable.
        Special::create(['title' => 'A Sale', 'slug' => 'a-sale', 'store_id' => $storeA->id, 'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true])->products()->attach($product->id);
        Special::create(['title' => 'Chain', 'slug' => 'chain', 'store_id' => null, 'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true])->products()->attach($product->id);
        Special::create(['title' => 'B Sale', 'slug' => 'b-sale', 'store_id' => $storeB->id, 'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true])->products()->attach($product->id);

        // No store context: all three appear.
        $this->getJson('/api/specials')
            ->assertStatus(200)
            ->assertJsonCount(3, 'data');

        // Every SPARGS store sees the same sales.
        $titles = collect($this->getJson('/api/specials?store_id='.$storeA->id)
            ->assertStatus(200)
            ->json('data'))->pluck('title')->all();
        $this->assertEqualsCanonicalizing(['A Sale', 'Chain', 'B Sale'], $titles);
    }

    public function test_show_filters_stock_by_selected_store_not_sale_owner(): void
    {
        $storeA = Store::create([
            'name' => 'Store A', 'slug' => 'store-a', 'address' => 'a', 'city' => 'Durban',
            'province' => 'KZN', 'postal_code' => '4001', 'phone' => '0310000000',
            'latitude' => -29.85, 'longitude' => 31.02, 'delivery_radius_km' => 10,
            'is_active' => true,
        ]);
        $storeB = Store::create([
            'name' => 'Store B', 'slug' => 'store-b', 'address' => 'b', 'city' => 'Pretoria',
            'province' => 'GP', 'postal_code' => '0001', 'phone' => '0120000000',
            'latitude' => -25.7, 'longitude' => 28.2, 'delivery_radius_km' => 10,
            'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Beverages', 'slug' => 'beverages']);
        $milk = Product::create(['category_id' => $category->id, 'name' => 'Milk', 'slug' => 'milk', 'unit' => 'each', 'price' => 10.00, 'is_active' => true]);
        $bread = Product::create(['category_id' => $category->id, 'name' => 'Bread', 'slug' => 'bread', 'unit' => 'each', 'price' => 12.00, 'is_active' => true]);

        // Milk available at Store A only; Bread available at Store B only.
        StoreProduct::create(['store_id' => $storeA->id, 'product_id' => $milk->id, 'is_available' => true]);
        StoreProduct::create(['store_id' => $storeB->id, 'product_id' => $bread->id, 'is_available' => true]);

        $special = Special::create([
            'title' => 'A Sale', 'slug' => 'a-sale', 'store_id' => $storeA->id,
            'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true,
        ]);
        $special->products()->attach([$milk->id, $bread->id]);

        // Without a selected store, products available anywhere are shown.
        $products = $this->getJson('/api/specials/a-sale')
            ->assertStatus(200)
            ->json('data.products');

        $this->assertCount(2, $products);
        $this->getJson('/api/specials/a-sale?store_id='.$storeB->id)
            ->assertOk()->assertJsonCount(1, 'data.products')
            ->assertJsonPath('data.products.0.name', 'Bread');
    }

    public function test_sale_includes_variant_prices_and_store_availability(): void
    {
        $store = Store::create([
            'name' => 'Store', 'slug' => 'variant-store', 'address' => 'a', 'city' => 'Durban',
            'province' => 'KZN', 'postal_code' => '4001', 'phone' => '0310000000',
            'latitude' => -29.85, 'longitude' => 31.02, 'delivery_radius_km' => 10, 'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Clothes', 'slug' => 'clothes']);
        $small = Product::create(['category_id' => $category->id, 'name' => 'Small', 'slug' => 'small', 'unit' => 'each', 'price' => 100, 'variant_group' => 'shirt', 'is_active' => true]);
        $large = Product::create(['category_id' => $category->id, 'name' => 'Large', 'slug' => 'large', 'unit' => 'each', 'price' => 140, 'variant_group' => 'shirt', 'is_active' => true]);
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $small->id, 'is_available' => true]);
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $large->id, 'is_available' => true]);
        $sale = Special::create(['title' => 'Shirts', 'slug' => 'shirts', 'store_id' => $store->id, 'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true]);
        $sale->products()->attach($small->id);

        $variants = collect($this->getJson('/api/specials?store_id='.$store->id)->assertOk()->json('data.0.products.0.variants'));
        $this->assertEquals(140, $variants->firstWhere('id', $large->id)['effective_price']);
        $this->assertTrue($variants->firstWhere('id', $large->id)['in_stock']);
    }

    public function test_catalogue_applies_store_created_sales_at_all_stores(): void
    {
        $store = Store::create([
            'name' => 'Store', 'slug' => 'offer-store', 'address' => 'a', 'city' => 'Durban',
            'province' => 'KZN', 'postal_code' => '4001', 'phone' => '0310000000',
            'latitude' => -29.85, 'longitude' => 31.02, 'delivery_radius_km' => 10, 'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Food', 'slug' => 'food']);
        $product = Product::create(['category_id' => $category->id, 'name' => 'Milk', 'slug' => 'milk', 'unit' => 'each', 'price' => 20, 'is_active' => true]);
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $product->id, 'is_available' => true]);
        $sale = Special::create(['title' => 'Milk sale', 'slug' => 'milk-sale', 'store_id' => $store->id, 'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true]);
        $sale->products()->attach($product->id, ['special_price' => 15]);

        $this->getJson('/api/products/milk')->assertOk()
            ->assertJsonPath('data.available_offers.0.name', 'Milk sale')
            ->assertJsonPath('data.available_offers.0.discount_percent', 25)
            ->assertJsonPath('data.effective_price', 15)
            ->assertJsonPath('data.discount_percent', 25);
        $this->getJson('/api/products/milk?store_id='.$store->id)->assertOk()
            ->assertJsonPath('data.effective_price', 15);
    }
}
