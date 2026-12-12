<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;
use App\Models\Rider;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Spargs Sella is age-restricted: the API refuses an order containing an
 * age-restricted line unless checkout sent age_confirmed. The client-side
 * checkbox alone is never trusted.
 */
class SellaAgeGateTest extends TestCase
{
    use RefreshDatabase;

    private const LAT = '-29.8587';

    private const LNG = '31.0218';

    private function makeStore(): Store
    {
        return Store::create([
            'name' => 'Kokstad',
            'slug' => 'kokstad',
            'address' => '1 Main Street',
            'city' => 'Kokstad',
            'province' => 'KwaZulu-Natal',
            'postal_code' => '4700',
            'phone' => '+27 39 000 0000',
            'latitude' => self::LAT,
            'longitude' => self::LNG,
            'delivery_radius_km' => 50,
            'is_active' => true,
        ]);
    }

    private function makeRider(Store $store): Rider
    {
        $user = User::create([
            'name' => 'Test Rider',
            'email' => 'rider@example.com',
            'password' => Hash::make('password123'),
            'role' => UserRole::Rider,
            'phone' => '+27 76 123 4567',
            'is_active' => true,
        ]);

        return Rider::create([
            'user_id' => $user->id,
            'store_id' => $store->id,
            'is_available' => true,
            'vehicle_type' => 'motorbike',
            'max_radius_km' => 50,
        ]);
    }

    private function makeCustomer(): User
    {
        return User::create([
            'name' => 'Test Customer',
            'email' => 'customer@example.com',
            'password' => Hash::make('password123'),
            'role' => UserRole::Customer,
            'phone' => '+27 72 123 4567',
            'is_active' => true,
        ]);
    }

    private function makeProduct(bool $ageRestricted): Product
    {
        $category = Category::create([
            'name' => $ageRestricted ? 'Sella Beer' : 'Beverages',
            'slug' => $ageRestricted ? 'sella-beer' : 'beverages',
        ]);

        return Product::create([
            'category_id' => $category->id,
            'department' => $ageRestricted ? 'sella' : 'grocery',
            'age_restricted' => $ageRestricted,
            'name' => $ageRestricted ? 'Carling Black Label — 440ml can' : 'Coca-Cola 2L',
            'slug' => $ageRestricted ? 'carling-black-label-440ml-can' : 'coca-cola-2l',
            'unit' => $ageRestricted ? '440ml can' : 'each',
            'variant_group' => $ageRestricted ? 'sella-carling-black-label' : null,
            'variant_label' => $ageRestricted ? '440ml can' : null,
            'price' => $ageRestricted ? 27.99 : 22.00,
            'is_active' => true,
        ]);
    }

    private function stock(Store $store, Product $product): void
    {
        StoreProduct::create([
            'store_id' => $store->id,
            'product_id' => $product->id,
            'stock_quantity' => 10,
            'is_available' => true,
        ]);
    }

    public function test_age_restricted_item_requires_checkout_confirmation(): void
    {
        $store = $this->makeStore();
        $this->makeRider($store);
        $product = $this->makeProduct(ageRestricted: true);
        $this->stock($store, $product);
        $customer = $this->makeCustomer();

        $this->actingAs($customer)->postJson('/api/orders', [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'delivery_address' => '1 Test Street, Kokstad',
            'delivery_latitude' => self::LAT,
            'delivery_longitude' => self::LNG,
        ])->assertStatus(422)
            ->assertJsonPath('message', 'Confirm you are 18 or older to order age-restricted items');
    }

    public function test_age_restricted_item_orders_with_confirmation(): void
    {
        $store = $this->makeStore();
        $this->makeRider($store);
        $product = $this->makeProduct(ageRestricted: true);
        $this->stock($store, $product);
        $customer = $this->makeCustomer();

        $this->actingAs($customer)->postJson('/api/orders', [
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
            'age_confirmed' => true,
            'delivery_address' => '1 Test Street, Kokstad',
            'delivery_latitude' => self::LAT,
            'delivery_longitude' => self::LNG,
        ])->assertStatus(201)
            ->assertJsonPath('data.items.0.quantity', 2);
    }

    public function test_non_age_restricted_orders_need_no_confirmation(): void
    {
        $store = $this->makeStore();
        $this->makeRider($store);
        $product = $this->makeProduct(ageRestricted: false);
        $this->stock($store, $product);
        $customer = $this->makeCustomer();

        $this->actingAs($customer)->postJson('/api/orders', [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'delivery_address' => '1 Test Street, Kokstad',
            'delivery_latitude' => self::LAT,
            'delivery_longitude' => self::LNG,
        ])->assertStatus(201);
    }

    public function test_sella_catalogue_is_scopable_by_department(): void
    {
        $store = $this->makeStore();
        $sella = $this->makeProduct(ageRestricted: true);
        $grocery = $this->makeProduct(ageRestricted: false);
        $this->stock($store, $sella);
        $this->stock($store, $grocery);

        $this->getJson('/api/products?department=sella&per_page=100')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'carling-black-label-440ml-can')
            ->assertJsonPath('data.0.age_restricted', true);
    }
}
