<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Promotion;
use App\Models\PromotionRedemption;
use App\Models\Special;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class PromotionRedemptionTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create(['role' => UserRole::Customer]);
    }

    private function makePromotion(array $overrides = []): Promotion
    {
        return Promotion::create(array_merge([
            'code' => 'SAVE10',
            'type' => 'percentage',
            'value' => 10,
            'min_order_cents' => 0,
            'max_uses' => null,
            'used_count' => 0,
            'is_active' => true,
        ], $overrides));
    }

    public function test_validate_rejects_fully_redeemed_codes(): void
    {
        $this->makePromotion(['max_uses' => 5, 'used_count' => 5]);

        $this->actingAs($this->customer)
            ->postJson('/api/promotions/validate', ['code' => 'SAVE10'])
            ->assertStatus(422)
            ->assertJsonPath('error', 'Code fully redeemed');
    }

    public function test_validate_rejects_expired_codes(): void
    {
        $this->makePromotion(['expires_at' => now()->subDay()]);

        $this->actingAs($this->customer)
            ->postJson('/api/promotions/validate', ['code' => 'SAVE10'])
            ->assertStatus(422)
            ->assertJsonPath('error', 'Code expired');
    }

    public function test_validate_rejects_orders_below_the_minimum(): void
    {
        $this->makePromotion(['min_order_cents' => 5000]);

        $this->actingAs($this->customer)
            ->postJson('/api/promotions/validate', ['code' => 'SAVE10', 'subtotal_cents' => 4400])
            ->assertStatus(422)
            ->assertJsonPath('error', 'Minimum order amount not met')
            ->assertJsonPath('min_order_cents', 5000);
    }

    public function test_validate_computes_percentage_discount(): void
    {
        $this->makePromotion(['type' => 'percentage', 'value' => 10]);

        $this->actingAs($this->customer)
            ->postJson('/api/promotions/validate', ['code' => 'SAVE10', 'subtotal_cents' => 4400])
            ->assertStatus(200)
            ->assertJsonPath('valid', true)
            ->assertJsonPath('discount_cents', 440)
            ->assertJsonPath('new_total_cents', 3960);
    }

    public function test_validate_caps_fixed_discounts_at_the_subtotal(): void
    {
        $this->makePromotion(['type' => 'fixed', 'value' => 10000]);

        $this->actingAs($this->customer)
            ->postJson('/api/promotions/validate', ['code' => 'SAVE10', 'subtotal_cents' => 4400])
            ->assertStatus(200)
            ->assertJsonPath('discount_cents', 4400)
            ->assertJsonPath('new_total_cents', 0);
    }

    public function test_apply_is_a_quote_and_does_not_consume_a_use(): void
    {
        $promo = $this->makePromotion();

        $this->actingAs($this->customer)
            ->postJson('/api/promotions/apply', ['code' => 'SAVE10', 'subtotal_cents' => 1000])
            ->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('discount_cents', 100);

        $this->assertSame(0, $promo->fresh()->used_count, 'quoting a code must not burn it');
    }

    public function test_apply_still_refuses_a_fully_redeemed_code(): void
    {
        $promo = $this->makePromotion(['max_uses' => 2, 'used_count' => 2]);

        $this->actingAs($this->customer)
            ->postJson('/api/promotions/apply', ['code' => 'SAVE10'])
            ->assertStatus(422)
            ->assertJsonPath('error', 'Code fully redeemed');

        $this->assertSame(2, $promo->fresh()->used_count);
    }

    private function makeStore(): Store
    {
        return Store::create([
            'name' => 'Promo Pickup',
            'slug' => 'promo-pickup-'.uniqid(),
            'address' => '1 Promo Road',
            'city' => 'Kokstad',
            'province' => 'KwaZulu-Natal',
            'postal_code' => '4700',
            'phone' => '+27 39 000 0001',
            'latitude' => '-30.5472',
            'longitude' => '29.4240',
            'delivery_radius_km' => 20,
            'is_active' => true,
        ]);
    }

    private function makeProduct(): Product
    {
        $category = Category::create(['name' => 'Promo Cat', 'slug' => 'promo-cat-'.uniqid()]);

        return Product::create([
            'category_id' => $category->id,
            'name' => 'Promo Product',
            'slug' => 'promo-product-'.uniqid(),
            'unit' => 'each',
            'price' => 18.99,
            'is_active' => true,
        ]);
    }

    private function placeOrder(Store $store, Product $product, array $overrides = []): \Illuminate\Testing\TestResponse
    {
        return $this->actingAs($this->customer)->postJson('/api/orders', array_merge([
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
            'fulfilment_method' => 'pickup',
            'store_id' => $store->id,
        ], $overrides));
    }

    public function test_placing_an_order_redeems_the_promotion_once(): void
    {
        Queue::fake();

        $store = $this->makeStore();
        $product = $this->makeProduct();
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $product->id, 'stock_quantity' => 10, 'is_available' => true]);
        $promo = $this->makePromotion(['type' => 'fixed', 'value' => 500]);

        $response = $this->placeOrder($store, $product, ['promotion_code' => 'SAVE10'])
            ->assertStatus(201);

        $order = Order::findOrFail($response->json('data.id'));

        // 2 x 18.99 = 37.98, minus the fixed R5.
        $this->assertSame('5.00', $order->discount);
        $this->assertSame('32.98', $order->total);
        $this->assertSame($promo->id, $order->promotion_id);
        $this->assertSame('SAVE10', $order->promotion_code);
        $this->assertSame(1, $promo->fresh()->used_count);
        $this->assertDatabaseHas('promotion_redemptions', [
            'promotion_id' => $promo->id,
            'order_id' => $order->id,
            'customer_id' => $this->customer->id,
            'discount_cents' => 500,
        ]);
    }

    public function test_product_sale_flows_into_the_simulated_payment_amount(): void
    {
        Queue::fake();

        $store = $this->makeStore();
        $product = $this->makeProduct();
        $product->update(['sale_price' => 14.99]);
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $product->id, 'stock_quantity' => 10, 'is_available' => true]);

        $orderId = $this->placeOrder($store, $product, ['payment_method' => 'card'])
            ->assertStatus(201)
            ->json('data.id');
        $order = Order::findOrFail($orderId);
        $this->assertSame('29.98', $order->total);
        $this->assertSame('14.99', $order->items()->firstOrFail()->unit_price);

        $intent = $this->actingAs($this->customer)
            ->postJson('/api/payments/intent', [
                'order_id' => $orderId,
                'idempotency_key' => 'sale-payment-'.uniqid(),
            ])
            ->assertCreated()
            ->assertJsonPath('data.amount_cents', 2998);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent->json('data.provider_intent_id'),
                'client_secret' => $intent->json('data.client_secret'),
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'succeeded');

        $this->assertDatabaseHas('transactions', ['order_id' => $orderId, 'type' => 'payment', 'amount' => 29.98]);
    }

    public function test_store_special_flows_into_the_simulated_payment_amount(): void
    {
        Queue::fake();

        $store = $this->makeStore();
        $product = $this->makeProduct();
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $product->id, 'stock_quantity' => 10, 'is_available' => true]);
        $special = Special::create([
            'store_id' => $store->id,
            'title' => 'Weekend special',
            'slug' => 'weekend-'.uniqid(),
            'start_date' => now()->subDay(),
            'end_date' => now()->addDay(),
            'is_active' => true,
        ]);
        $special->products()->attach($product->id, ['special_price' => 12.99]);

        $orderId = $this->placeOrder($store, $product, ['payment_method' => 'card'])
            ->assertStatus(201)
            ->json('data.id');
        $order = Order::findOrFail($orderId);
        $this->assertSame('25.98', $order->total);
        $this->assertSame($special->id, $order->items()->firstOrFail()->special_id);

        $intent = $this->actingAs($this->customer)
            ->postJson('/api/payments/intent', [
                'order_id' => $orderId,
                'idempotency_key' => 'special-payment-'.uniqid(),
            ])
            ->assertCreated()
            ->assertJsonPath('data.amount_cents', 2598);

        $this->actingAs($this->customer)
            ->postJson('/api/payments/confirm', [
                'payment_intent_id' => $intent->json('data.provider_intent_id'),
                'client_secret' => $intent->json('data.client_secret'),
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'succeeded');

        $this->assertDatabaseHas('transactions', ['order_id' => $orderId, 'type' => 'payment', 'amount' => 25.98]);
    }

    public function test_a_replayed_order_does_not_redeem_twice(): void
    {
        Queue::fake();

        $store = $this->makeStore();
        $product = $this->makeProduct();
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $product->id, 'stock_quantity' => 10, 'is_available' => true]);
        $promo = $this->makePromotion(['type' => 'percentage', 'value' => 10]);

        $payload = ['promotion_code' => 'SAVE10', 'idempotency_key' => 'promo-replay-1'];
        $first = $this->placeOrder($store, $product, $payload)->assertStatus(201);
        $second = $this->placeOrder($store, $product, $payload)->assertStatus(201);

        $this->assertSame($first->json('data.id'), $second->json('data.id'));
        $this->assertSame(1, Order::count());
        $this->assertSame(1, $promo->fresh()->used_count);
        $this->assertSame(1, PromotionRedemption::count());
    }

    public function test_a_fully_redeemed_code_rejects_the_order_without_creating_it(): void
    {
        Queue::fake();

        $store = $this->makeStore();
        $product = $this->makeProduct();
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $product->id, 'stock_quantity' => 10, 'is_available' => true]);
        $this->makePromotion(['max_uses' => 1, 'used_count' => 1]);

        $this->placeOrder($store, $product, ['promotion_code' => 'SAVE10'])
            ->assertStatus(422)
            ->assertJsonPath('message', 'Promo code fully redeemed');

        $this->assertSame(0, Order::count());
    }

    public function test_cancelling_the_order_releases_the_promotion_use(): void
    {
        Queue::fake();

        $store = $this->makeStore();
        $product = $this->makeProduct();
        StoreProduct::create(['store_id' => $store->id, 'product_id' => $product->id, 'stock_quantity' => 10, 'is_available' => true]);
        $promo = $this->makePromotion(['type' => 'fixed', 'value' => 200]);

        $orderId = $this->placeOrder($store, $product, ['promotion_code' => 'SAVE10'])
            ->assertStatus(201)
            ->json('data.id');

        $this->assertSame(1, $promo->fresh()->used_count);

        $this->actingAs($this->customer)
            ->postJson("/api/orders/{$orderId}/cancel")
            ->assertStatus(200);

        $this->assertSame(0, $promo->fresh()->used_count, 'cancelling gives the use back');
        $this->assertNotNull(PromotionRedemption::where('order_id', $orderId)->first()->released_at);

        // A second release pass (e.g. another cancel attempt) must not
        // decrement below zero.
        $this->actingAs($this->customer)
            ->postJson("/api/orders/{$orderId}/cancel")
            ->assertStatus(409);
        $this->assertSame(0, $promo->fresh()->used_count);
    }
}
