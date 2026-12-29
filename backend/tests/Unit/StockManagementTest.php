<?php

namespace Tests\Unit;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentIntent;
use App\Models\Product;
use App\Models\Rider;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
use App\Services\GamificationService;
use App\Services\OrderClaim;
use App\Services\OrderStateMachine;
use App\Services\RiderOrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StockManagementTest extends TestCase
{
    use RefreshDatabase;

    private RiderOrderService $riderOrders;

    private Store $store;

    private StoreProduct $storeProduct;

    private Rider $rider;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();

        $stateMachine = new OrderStateMachine;
        $this->riderOrders = new RiderOrderService($stateMachine, new GamificationService, new OrderClaim($stateMachine));

        $customer = User::factory()->create(['role' => UserRole::Customer]);
        $riderUser = User::factory()->create(['role' => UserRole::Rider]);
        $this->store = Store::create([
            'name' => 'Durban Central', 'slug' => 'durban-central', 'address' => '123 West St',
            'city' => 'Durban', 'province' => 'KwaZulu-Natal', 'postal_code' => '4001',
            'latitude' => -29.85, 'longitude' => 31.025, 'delivery_radius_km' => 5,
            'phone' => '+27 31 555 0100', 'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Beverages', 'slug' => 'beverages']);
        $product = Product::create([
            'category_id' => $category->id, 'name' => 'Sparkling Water', 'slug' => 'sparkling-water',
            'price' => 12.50, 'unit' => 'each', 'is_active' => true,
        ]);
        $this->storeProduct = StoreProduct::create([
            'store_id' => $this->store->id, 'product_id' => $product->id, 'is_available' => true,
        ]);
        $this->rider = Rider::create([
            'user_id' => $riderUser->id, 'store_id' => $this->store->id, 'is_available' => true,
            'approved_at' => now(), 'max_radius_km' => 10, 'total_deliveries' => 0,
            'average_rating' => 0, 'xp' => 0, 'level' => 1,
        ]);
        $this->order = Order::create([
            'order_number' => 'ORD-STOCK-1', 'customer_id' => $customer->id,
            'store_id' => $this->store->id, 'rider_id' => $this->rider->id,
            'status' => OrderStatus::Preparing, 'payment_status' => PaymentStatus::Pending,
            'payment_method' => 'cash', 'subtotal' => 12.50, 'delivery_fee' => 10,
            'total' => 22.50, 'delivery_latitude' => -29.85, 'delivery_longitude' => 31.02,
        ]);
        OrderItem::create([
            'order_id' => $this->order->id, 'product_id' => $product->id,
            'store_product_id' => $this->storeProduct->id, 'quantity' => 1,
            'unit_price' => 12.50, 'total_price' => 12.50,
            'product_snapshot' => ['name' => $product->name, 'unit' => 'each', 'slug' => $product->slug],
        ]);
    }

    public function test_available_items_can_be_marked_bought_without_inventory_counters(): void
    {
        $updated = $this->riderOrders->markItemsBought($this->rider, $this->order->id);

        $this->assertSame(OrderStatus::Preparing, $updated->status);
        $this->assertNotNull($updated->items->first()->bought_at);
        $this->assertTrue($this->storeProduct->fresh()->is_available);
    }

    public function test_repeating_the_bought_action_does_not_change_the_order_again(): void
    {
        $this->riderOrders->markItemsBought($this->rider, $this->order->id);
        $firstBoughtAt = $this->order->items()->first()->bought_at;

        $updated = $this->riderOrders->markItemsBought($this->rider, $this->order->id);

        $this->assertSame(OrderStatus::Preparing, $updated->status);
        $this->assertEquals($firstBoughtAt, $updated->items->first()->bought_at);
    }

    public function test_unavailable_order_item_cancels_the_whole_order(): void
    {
        $this->storeProduct->update(['is_available' => false]);

        $updated = $this->riderOrders->markItemsBought($this->rider, $this->order->id);

        $this->assertSame(OrderStatus::Cancelled, $updated->status);
        $this->assertNull($updated->items->first()->bought_at);
        $this->assertSame('rider_item_unavailable', $updated->activityLogs()->latest('id')->first()->metadata['source']);
    }

    public function test_unavailable_item_cancellation_refunds_a_paid_card_order(): void
    {
        $this->order->forceFill([
            'payment_method' => 'card',
            'payment_status' => PaymentStatus::Paid,
        ])->save();
        $intent = PaymentIntent::create([
            'order_id' => $this->order->id,
            'provider' => 'simulated',
            'provider_intent_id' => 'pi_sim_ok_stock_unavailable_'.$this->order->id,
            'client_secret' => 'secret',
            'amount_cents' => 2250,
            'currency' => 'zar',
            'status' => 'succeeded',
            'idempotency_key' => 'key_stock_unavailable_'.$this->order->id,
            'confirmed_at' => now(),
        ]);
        $this->assertDatabaseHas('payment_intents', [
            'order_id' => $this->order->id,
            'status' => 'succeeded',
            'provider_intent_id' => $intent->provider_intent_id,
        ]);
        $this->assertTrue(PaymentIntent::where('order_id', $this->order->id)
            ->whereIn('status', ['succeeded', 'partially_refunded'])
            ->exists());
        $this->storeProduct->update(['is_available' => false]);

        $updated = $this->riderOrders->markItemsBought($this->rider, $this->order->id);

        $this->assertSame(OrderStatus::Cancelled, $updated->status);
        $this->assertSame(PaymentStatus::Refunded, $updated->fresh()->payment_status);
        $this->assertDatabaseHas('transactions', ['order_id' => $this->order->id, 'type' => 'refund']);
    }
}
