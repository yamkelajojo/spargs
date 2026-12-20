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
use Illuminate\Support\Str;
use Tests\TestCase;

/**
 * The cart/checkout screens show a delivery fee before the server prices the
 * order; both must use the same numbers (exposed by GET /api/pricing), and
 * the free-delivery threshold must actually be honoured at placement.
 */
class PricingConfigTest extends TestCase
{
    use RefreshDatabase;

    private const LAT = '-29.8587';

    private const LNG = '31.0218';

    protected function setUp(): void
    {
        parent::setUp();
        config(['dispatch.delivery_fee' => 35, 'dispatch.free_delivery_threshold' => 350]);
    }

    private function makeStore(): Store
    {
        return Store::create([
            'name' => 'Pricing Store',
            'slug' => 'pricing-store',
            'address' => '1 Price Street',
            'city' => 'Durban',
            'province' => 'KwaZulu-Natal',
            'postal_code' => '4001',
            'phone' => '+27 31 000 0001',
            'latitude' => self::LAT,
            'longitude' => self::LNG,
            'delivery_radius_km' => 50,
            'is_active' => true,
        ]);
    }

    private function makeRider(Store $store): Rider
    {
        $user = User::create([
            'name' => 'Pricing Rider',
            'email' => 'pricing-rider@example.com',
            'password' => Hash::make('password123'),
            'role' => UserRole::Rider,
            'phone' => '+27 76 111 0000',
            'is_active' => true,
        ]);

        return Rider::create([
            'user_id' => $user->id,
            'store_id' => $store->id,
            'is_available' => true,
            'vehicle_type' => 'motorbike',
            'max_radius_km' => 50,
            'approved_at' => now(),
        ]);
    }

    private function makeCustomer(): User
    {
        return User::create([
            'name' => 'Pricing Customer',
            'email' => 'pricing-customer@example.com',
            'password' => Hash::make('password123'),
            'role' => UserRole::Customer,
            'phone' => '+27 72 111 0000',
            'is_active' => true,
        ]);
    }

    private function makeProduct(float $price): Product
    {
        $category = Category::create([
            'name' => 'Pricing Pantry',
            'slug' => 'pricing-pantry-'.Str::random(4),
        ]);

        return Product::create([
            'category_id' => $category->id,
            'name' => 'Priced Item '.Str::random(4),
            'slug' => 'priced-item-'.Str::random(6),
            'unit' => 'each',
            'price' => $price,
            'is_active' => true,
        ]);
    }

    private function stock(Store $store, Product $product): void
    {
        StoreProduct::create([
            'store_id' => $store->id,
            'product_id' => $product->id,
            'stock_quantity' => 20,
            'is_available' => true,
        ]);
    }

    public function test_pricing_endpoint_reports_configured_fee_and_threshold(): void
    {
        $this->getJson('/api/pricing')
            ->assertOk()
            ->assertJsonPath('data.delivery_fee', 35)
            ->assertJsonPath('data.delivery_fee_cents', 3500)
            ->assertJsonPath('data.free_delivery_threshold', 350)
            ->assertJsonPath('data.free_delivery_threshold_cents', 35000);
    }

    public function test_delivery_below_threshold_is_charged(): void
    {
        $store = $this->makeStore();
        $this->makeRider($store);
        $product = $this->makeProduct(22);
        $this->stock($store, $product);

        $this->actingAs($this->makeCustomer())->postJson('/api/orders', [
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
            'delivery_address' => '1 Test Street, Durban',
            'delivery_latitude' => self::LAT,
            'delivery_longitude' => self::LNG,
        ])->assertStatus(201)
            ->assertJsonPath('data.subtotal_cents', 4400)
            ->assertJsonPath('data.delivery_fee_cents', 3500)
            ->assertJsonPath('data.total_cents', 7900);
    }

    public function test_delivery_at_or_above_threshold_is_free(): void
    {
        $store = $this->makeStore();
        $this->makeRider($store);
        $product = $this->makeProduct(175);
        $this->stock($store, $product);

        $this->actingAs($this->makeCustomer())->postJson('/api/orders', [
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
            'delivery_address' => '1 Test Street, Durban',
            'delivery_latitude' => self::LAT,
            'delivery_longitude' => self::LNG,
        ])->assertStatus(201)
            ->assertJsonPath('data.subtotal_cents', 35000)
            ->assertJsonPath('data.delivery_fee_cents', 0)
            ->assertJsonPath('data.total_cents', 35000);
    }
}
