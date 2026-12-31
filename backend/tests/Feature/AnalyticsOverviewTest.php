<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Consolidated analytics overview: one payload per store and period, built
 * from real orders/items/riders/search events (see
 * docs/superpowers/specs/2026-12-21-analytics-overhaul-design.md).
 */
class AnalyticsOverviewTest extends TestCase
{
    use RefreshDatabase;

    private Store $store;

    private User $developer;

    private User $customer;

    private Category $category;

    private Product $product;

    private Product $secondProduct;

    protected function setUp(): void
    {
        parent::setUp();

        $this->store = Store::create([
            'name' => 'Analytics Store', 'slug' => 'analytics-store', 'address' => '1 Road',
            'city' => 'Kokstad', 'province' => 'KZN', 'postal_code' => '4700', 'phone' => '0390000001',
            'latitude' => -30.5472, 'longitude' => 29.4244, 'delivery_radius_km' => 10, 'is_active' => true,
        ]);

        $this->developer = User::create([
            'name' => 'Dev', 'email' => 'dev-analytics@example.com', 'password' => bcrypt('password'),
            'role' => 'developer', 'is_active' => true,
        ]);

        $this->customer = User::create([
            'name' => 'Customer', 'email' => 'customer-analytics@example.com', 'password' => bcrypt('password'),
            'role' => 'customer', 'is_active' => true,
        ]);

        $this->category = Category::create(['name' => 'Bakery', 'slug' => 'analytics-bakery']);
        $this->product = $this->makeProduct('Fresh Bread', 'fresh-bread', 50, 'each');
        $this->secondProduct = $this->makeProduct('Milk 2L', 'milk-2l', 40, '2L');
    }

    /** `unit` is deliberately not mass-assignable on Product, so set it directly. */
    private function makeProduct(string $name, string $slug, float $price, string $unit): Product
    {
        $product = new Product([
            'category_id' => $this->category->id, 'name' => $name, 'slug' => $slug,
            'price' => $price, 'is_active' => true, 'department' => 'grocery',
        ]);
        $product->unit = $unit;
        $product->save();

        return $product;
    }

    private function makeOrder(
        string $number,
        float $total,
        string $status = 'delivered',
        array $extra = [],
    ): Order {
        return Order::create([
            'order_number' => $number,
            'customer_id' => $this->customer->id,
            'store_id' => $this->store->id,
            'status' => $status,
            'payment_status' => $status === 'delivered' ? 'paid' : 'pending',
            'subtotal' => $total,
            'delivery_fee' => 0,
            'total' => $total,
            ...$extra,
        ]);
    }

    private function makeItem(Order $order, Product $product, int $quantity, float $unitPrice): OrderItem
    {
        return OrderItem::create([
            'order_id' => $order->id,
            'product_id' => $product->id,
            'quantity' => $quantity,
            'unit_price' => $unitPrice,
            'total_price' => $quantity * $unitPrice,
            'product_snapshot' => ['name' => $product->name, 'image' => null, 'unit' => $product->unit, 'slug' => $product->slug],
        ]);
    }

    public function test_overview_kpis_aggregate_non_cancelled_orders(): void
    {
        $delivered = $this->makeOrder('AO-1', 100, 'delivered', ['created_at' => now()->subDays(2), 'payment_status' => 'paid']);
        $this->makeItem($delivered, $this->product, 2, 50);

        $confirmed = $this->makeOrder('AO-2', 80, 'confirmed', ['created_at' => now()->subDays(1), 'payment_status' => 'paid']);
        $this->makeItem($confirmed, $this->secondProduct, 2, 40);

        // Unpaid pending order must not inflate paid revenue.
        $unpaid = $this->makeOrder('AO-UNPAID', 200, 'confirmed', ['created_at' => now()->subDays(1), 'payment_status' => 'pending']);
        $this->makeItem($unpaid, $this->product, 1, 200);

        $this->makeOrder('AO-3', 50, 'cancelled', ['created_at' => now()->subDays(1)]);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertEqualsWithDelta(180.0, $json['kpis']['revenue'], 0.001);
        $this->assertSame(3, $json['kpis']['orders']);
        $this->assertSame(5, $json['kpis']['units']);
    }

    public function test_overview_kpis_compare_against_the_previous_period(): void
    {
        $current = $this->makeOrder('AO-CUR', 100, 'delivered', ['created_at' => now()->subDays(2)]);
        $this->makeItem($current, $this->product, 1, 100);

        $previous = $this->makeOrder('AO-PREV', 50, 'delivered', ['created_at' => now()->subDays(35)]);
        $this->makeItem($previous, $this->product, 1, 50);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertEqualsWithDelta(50.0, $json['kpis']['revenue_previous'], 0.001);
        $this->assertEqualsWithDelta(100.0, $json['kpis']['revenue_delta_pct'], 0.001);
    }

    public function test_overview_order_mix_splits_fulfilment_payment_and_customer_type(): void
    {
        $newCustomer = User::create([
            'name' => 'New Customer', 'email' => 'new-customer@example.com', 'password' => bcrypt('password'),
            'role' => 'customer', 'is_active' => true,
        ]);

        // Returning: this customer already ordered before the period.
        $this->makeOrder('AO-OLD', 20, 'delivered', ['created_at' => now()->subDays(60)]);

        // Paid card order counts in payment mix.
        $this->makeOrder('AO-MIX-1', 100, 'delivered', [
            'created_at' => now()->subDays(2),
            'fulfilment_method' => 'delivery',
            'payment_method' => 'card',
            'payment_status' => 'paid',
        ]);
        // Unpaid card order does NOT count in payment mix.
        $this->makeOrder('AO-MIX-UNPAID', 60, 'confirmed', [
            'created_at' => now()->subDays(1),
            'fulfilment_method' => 'delivery',
            'payment_method' => 'ozow',
            'payment_status' => 'pending',
        ]);
        // Paid cash-on-delivery order counts as cash in payment mix.
        $this->makeOrder('AO-MIX-2', 80, 'delivered', [
            'created_at' => now()->subDays(1),
            'fulfilment_method' => 'pickup',
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'paid',
            'customer_id' => $newCustomer->id,
        ]);
        // Unpaid cash order does NOT count as completed cash payment.
        $this->makeOrder('AO-MIX-CASH-UNPAID', 40, 'confirmed', [
            'created_at' => now()->subDays(1),
            'fulfilment_method' => 'delivery',
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'pending',
        ]);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertSame(3, $json['order_mix']['fulfilment']['delivery']);
        $this->assertSame(1, $json['order_mix']['fulfilment']['pickup']);
        $this->assertSame(1, $json['order_mix']['payment']['card']);
        $this->assertSame(0, $json['order_mix']['payment']['ozow']);
        $this->assertSame(1, $json['order_mix']['payment']['cash']);
        $this->assertSame(1, $json['order_mix']['customer']['new']);
        $this->assertSame(1, $json['order_mix']['customer']['returning']);
    }

    public function test_overview_cancellations_group_reasons_and_lost_revenue(): void
    {
        // Paid cancelled order counts as lost revenue.
        $first = $this->makeOrder('AO-CAN-1', 50, 'cancelled', [
            'created_at' => now()->subDays(3), 'payment_status' => 'paid',
        ]);
        \App\Models\OrderActivityLog::create([
            'order_id' => $first->id, 'event_type' => 'cancelled',
            'old_status' => 'confirmed', 'new_status' => 'cancelled',
            'metadata' => ['reason' => 'Customer requested cancellation'], 'created_at' => now()->subDays(3),
        ]);

        // Unpaid cancelled order does NOT count as lost revenue.
        $second = $this->makeOrder('AO-CAN-2', 30, 'cancelled', [
            'created_at' => now()->subDays(2), 'payment_status' => 'pending',
        ]);
        \App\Models\OrderActivityLog::create([
            'order_id' => $second->id, 'event_type' => 'cancelled',
            'old_status' => 'confirmed', 'new_status' => 'cancelled',
            'metadata' => ['reason' => 'No available riders'], 'created_at' => now()->subDays(2),
        ]);

        $this->makeOrder('AO-OK', 100, 'delivered', ['created_at' => now()->subDays(1), 'payment_status' => 'paid']);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertSame(2, $json['cancellations']['count']);
        $this->assertEqualsWithDelta(50.0, $json['cancellations']['lost_revenue'], 0.001);

        $reasons = collect($json['cancellations']['reasons'])->keyBy('reason');
        $this->assertSame(1, $reasons['Customer requested cancellation']['count']);
        $this->assertEqualsWithDelta(50.0, $reasons['Customer requested cancellation']['lost_revenue'], 0.001);
        // The unpaid cancelled order has a reason log but no lost_revenue.
        $this->assertSame(1, $reasons['No available riders']['count']);
        $this->assertEqualsWithDelta(0.0, $reasons['No available riders']['lost_revenue'], 0.001);
    }

    public function test_overview_delivery_promise_compares_actual_against_promised_minutes(): void
    {
        // Late: 40 minutes actual against a 30-minute promise.
        $late = $this->makeOrder('AO-LATE', 100, 'delivered', [
            'created_at' => now()->subDays(5),
            'eta_seconds' => 1800,
        ]);
        $late->forceFill(['customer_confirmed_at' => now()->subDays(5)->addMinutes(40)])->save();

        // On time: 25 minutes actual against the same promise.
        $onTime = $this->makeOrder('AO-ONTIME', 100, 'delivered', [
            'created_at' => now()->subDays(4),
            'eta_seconds' => 1800,
        ]);
        $onTime->forceFill(['customer_confirmed_at' => now()->subDays(4)->addMinutes(25)])->save();

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertSame(2, $json['delivery']['delivered_count']);
        $this->assertEqualsWithDelta(32.5, $json['delivery']['avg_minutes'], 0.1);
        $this->assertEqualsWithDelta(50.0, $json['delivery']['on_time_pct'], 0.1);
        $this->assertSame(1, $json['delivery']['late_orders']);
    }

    public function test_overview_fleet_reports_workload_and_real_gps_distance(): void
    {
        $riderUser = User::create([
            'name' => 'Thabo Rider', 'email' => 'thabo-rider@example.com', 'password' => bcrypt('password'),
            'role' => 'rider', 'is_active' => true,
        ]);
        $rider = \App\Models\Rider::create([
            'user_id' => $riderUser->id, 'store_id' => $this->store->id,
            'is_available' => true, 'max_radius_km' => 30,
        ]);

        $first = $this->makeOrder('AO-FLEET-1', 100, 'delivered', [
            'created_at' => now()->subDays(2), 'rider_id' => $rider->id,
        ]);
        $second = $this->makeOrder('AO-FLEET-2', 60, 'delivered', [
            'created_at' => now()->subDays(1), 'rider_id' => $rider->id,
        ]);

        // ~1.11 km apart (0.01 degrees of latitude), recorded on the first order.
        \App\Models\RiderLocation::create([
            'rider_id' => $rider->id, 'order_id' => $first->id,
            'latitude' => -30.50, 'longitude' => 29.40, 'recorded_at' => now()->subDays(2),
        ]);
        \App\Models\RiderLocation::create([
            'rider_id' => $rider->id, 'order_id' => $first->id,
            'latitude' => -30.51, 'longitude' => 29.40, 'recorded_at' => now()->subDays(2)->addMinutes(10),
        ]);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertCount(1, $json['fleet']);
        $row = $json['fleet'][0];
        $this->assertSame($rider->id, $row['rider_id']);
        $this->assertSame('Thabo Rider', $row['name']);
        $this->assertTrue($row['available']);
        $this->assertSame(2, $row['deliveries']);
        $this->assertEqualsWithDelta(1.11, $row['distance_km'], 0.05);
    }

    public function test_overview_search_terms_rank_by_frequency(): void
    {
        foreach ([['rice', 2], ['apples', 1]] as [$query, $times]) {
            for ($i = 0; $i < $times; $i++) {
                \App\Models\UserTrackingEvent::create([
                    'customer_id' => $this->customer->id, 'event_type' => 'search',
                    'search_query' => $query, 'created_at' => now()->subDay(),
                ]);
            }
        }

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertSame('rice', $json['search'][0]['query']);
        $this->assertSame(2, $json['search'][0]['count']);
        $this->assertSame('apples', $json['search'][1]['query']);
    }

    public function test_overview_lists_terms_that_found_nothing(): void
    {
        \App\Models\UserTrackingEvent::create([
            'customer_id' => $this->customer->id, 'event_type' => 'search',
            'search_query' => 'dragonfruit', 'result_count' => 0, 'created_at' => now()->subDay(),
        ]);
        \App\Models\UserTrackingEvent::create([
            'customer_id' => $this->customer->id, 'event_type' => 'search',
            'search_query' => 'rice', 'result_count' => 12, 'created_at' => now()->subDay(),
        ]);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertSame('dragonfruit', $json['search_zero'][0]['query']);
        $this->assertSame(1, $json['search_zero'][0]['count']);
        $this->assertCount(1, $json['search_zero']);
    }

    public function test_overview_ranks_top_products_and_category_share_with_previous_period_change(): void
    {
        $current = $this->makeOrder('AO-RANK-1', 140, 'delivered', ['created_at' => now()->subDays(2)]);
        $this->makeItem($current, $this->product, 2, 50);
        $this->makeItem($current, $this->secondProduct, 1, 40);

        $previous = $this->makeOrder('AO-RANK-0', 50, 'delivered', ['created_at' => now()->subDays(35)]);
        $this->makeItem($previous, $this->product, 1, 50);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $top = $json['top_products'][0];
        $this->assertSame('Fresh Bread', $top['name']);
        $this->assertEqualsWithDelta(100.0, $top['revenue'], 0.001);
        $this->assertSame(2, $top['units']);
        $this->assertEqualsWithDelta(71.4, $top['share'], 0.1);

        $category = $json['categories'][0];
        $this->assertSame('Bakery', $category['name']);
        $this->assertEqualsWithDelta(140.0, $category['revenue'], 0.001);
        $this->assertEqualsWithDelta(180.0, $category['delta_pct'], 0.1);
    }

    public function test_overview_timeseries_fills_daily_revenue_and_units_with_previous_overlay(): void
    {
        $day = now()->subDays(2);
        $order = $this->makeOrder('AO-TS-1', 100, 'delivered', ['created_at' => $day]);
        $this->makeItem($order, $this->product, 1, 100);

        $this->makeOrder('AO-TS-0', 50, 'delivered', ['created_at' => now()->subDays(35)]);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertCount(30, $json['timeseries']);

        // Buckets are retail days (Africa/Johannesburg), so the order lands on
        // its South African date, not its UTC one.
        $retailDate = $day->copy()->timezone('Africa/Johannesburg')->toDateString();
        $entry = collect($json['timeseries'])->firstWhere('date', $retailDate);
        $this->assertEqualsWithDelta(100.0, $entry['revenue'], 0.001);
        $this->assertSame(1, $entry['units']);
        $this->assertSame(1, $entry['orders']);

        // The previous period's order is overlaid on the same timeline.
        $this->assertEqualsWithDelta(50.0, collect($json['timeseries'])->sum('revenue_previous'), 0.001);
    }

    public function test_overview_accepts_a_custom_date_window(): void
    {
        $inside = $this->makeOrder('AO-CUSTOM-1', 100, 'delivered', ['created_at' => now()->subDays(3)]);
        $this->makeItem($inside, $this->product, 1, 100);

        $outside = $this->makeOrder('AO-CUSTOM-2', 70, 'delivered', ['created_at' => now()->subDays(20)]);
        $this->makeItem($outside, $this->product, 1, 70);

        $start = now()->subDays(5)->toDateString();
        $end = now()->subDays(1)->toDateString();

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=custom&start={$start}&end={$end}")
            ->assertOk()
            ->json();

        $this->assertEqualsWithDelta(100.0, $json['kpis']['revenue'], 0.001);
        $this->assertSame(1, $json['kpis']['orders']);
        $this->assertSame('custom', $json['meta']['period']);
        $this->assertSame($start, $json['meta']['start']);
        $this->assertSame($end, $json['meta']['end']);
    }

    public function test_overview_revenue_excludes_unpaid_and_refunded_orders(): void
    {
        // Paid orders count as revenue.
        $paidCard = $this->makeOrder('AO-REV-1', 100, 'delivered', [
            'created_at' => now()->subDays(2),
            'payment_method' => 'card',
            'payment_status' => 'paid',
        ]);
        $this->makeItem($paidCard, $this->product, 1, 100);

        $paidOzow = $this->makeOrder('AO-REV-2', 80, 'delivered', [
            'created_at' => now()->subDays(2),
            'payment_method' => 'ozow',
            'payment_status' => 'paid',
        ]);
        $this->makeItem($paidOzow, $this->product, 1, 80);

        $paidCash = $this->makeOrder('AO-REV-3', 60, 'delivered', [
            'created_at' => now()->subDays(2),
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'paid',
        ]);
        $this->makeItem($paidCash, $this->product, 1, 60);

        // Pending online order does NOT count as revenue.
        $pendingCard = $this->makeOrder('AO-REV-4', 200, 'confirmed', [
            'created_at' => now()->subDays(1),
            'payment_method' => 'card',
            'payment_status' => 'pending',
        ]);
        $this->makeItem($pendingCard, $this->product, 1, 200);

        $pendingCash = $this->makeOrder('AO-REV-5', 150, 'confirmed', [
            'created_at' => now()->subDays(1),
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'pending',
        ]);
        $this->makeItem($pendingCash, $this->product, 1, 150);

        // Refunded order does NOT count as revenue.
        $refunded = $this->makeOrder('AO-REV-6', 90, 'delivered', [
            'created_at' => now()->subDays(1),
            'payment_method' => 'payfast',
            'payment_status' => 'refunded',
        ]);
        $this->makeItem($refunded, $this->product, 1, 90);

        // Cancelled order does NOT count as revenue.
        $cancelled = $this->makeOrder('AO-REV-7', 70, 'cancelled', [
            'created_at' => now()->subDays(1),
            'payment_method' => 'card',
            'payment_status' => 'refunded',
        ]);
        $this->makeItem($cancelled, $this->product, 1, 70);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        // 100 + 80 + 60 = 240 paid revenue only.
        $this->assertEqualsWithDelta(240.0, $json['kpis']['revenue'], 0.001);
        // All 7 non-cancelled... wait, cancelled is excluded from orders count.
        // 6 non-cancelled orders (3 paid + 2 pending + 1 refunded).
        $this->assertSame(6, $json['kpis']['orders']);
        // Units: all non-cancelled orders have items = 6 units.
        $this->assertSame(6, $json['kpis']['units']);

        // Payment mix: card=1, ozow=1, payfast=0 (refunded), cash=1 (paid cash only).
        $this->assertSame(1, $json['order_mix']['payment']['card']);
        $this->assertSame(1, $json['order_mix']['payment']['ozow']);
        $this->assertSame(0, $json['order_mix']['payment']['payfast']);
        $this->assertSame(1, $json['order_mix']['payment']['cash']);
    }

    public function test_overview_timeseries_only_counts_paid_revenue(): void
    {
        $day = now()->subDays(2);

        $paid = $this->makeOrder('AO-TS-PAID', 100, 'delivered', [
            'created_at' => $day,
            'payment_method' => 'card',
            'payment_status' => 'paid',
        ]);
        $this->makeItem($paid, $this->product, 1, 100);

        $unpaid = $this->makeOrder('AO-TS-UNPAID', 50, 'confirmed', [
            'created_at' => $day,
            'payment_method' => 'ozow',
            'payment_status' => 'pending',
        ]);
        $this->makeItem($unpaid, $this->product, 1, 50);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $retailDate = $day->copy()->timezone('Africa/Johannesburg')->toDateString();
        $entry = collect($json['timeseries'])->firstWhere('date', $retailDate);
        $this->assertEqualsWithDelta(100.0, $entry['revenue'], 0.001);
        $this->assertSame(2, $entry['orders']);
        // Units track paid orders alongside received revenue.
        $this->assertSame(1, $entry['units']);
    }

    public function test_overview_can_switch_comparison_off(): void
    {
        $current = $this->makeOrder('AO-NONE-1', 100, 'delivered', ['created_at' => now()->subDays(2)]);
        $this->makeItem($current, $this->product, 1, 100);
        $this->makeOrder('AO-NONE-0', 50, 'delivered', ['created_at' => now()->subDays(35)]);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d&compare=none")
            ->assertOk()
            ->json();

        $this->assertNull($json['kpis']['revenue_delta_pct']);
        $this->assertEqualsWithDelta(0.0, $json['kpis']['revenue_previous'], 0.001);
        $this->assertSame('none', $json['meta']['compare']);
        $this->assertEqualsWithDelta(0.0, collect($json['timeseries'])->sum('revenue_previous'), 0.001);
        $this->assertNull($json['categories'][0]['delta_pct']);
    }

    public function test_overview_can_compare_against_the_same_days_last_year(): void
    {
        $current = $this->makeOrder('AO-YEAR-1', 100, 'delivered', ['created_at' => now()->subDays(2)]);
        $this->makeItem($current, $this->product, 1, 100);

        $lastYear = $this->makeOrder('AO-YEAR-0', 40, 'delivered', ['created_at' => now()->subYear()->subDays(2)]);
        $this->makeItem($lastYear, $this->product, 1, 40);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d&compare=year")
            ->assertOk()
            ->json();

        $this->assertEqualsWithDelta(40.0, $json['kpis']['revenue_previous'], 0.001);
        $this->assertEqualsWithDelta(150.0, $json['kpis']['revenue_delta_pct'], 0.1);
        $this->assertEqualsWithDelta(40.0, collect($json['timeseries'])->sum('revenue_previous'), 0.001);
    }

    public function test_overview_filters_to_one_product_category(): void
    {
        $drinks = Category::create(['name' => 'Drinks', 'slug' => 'analytics-drinks']);
        $coke = new Product([
            'category_id' => $drinks->id, 'name' => 'Coke 500ml', 'slug' => 'coke-500ml',
            'price' => 20, 'is_active' => true, 'department' => 'grocery',
        ]);
        $coke->unit = 'each';
        $coke->save();

        $order = $this->makeOrder('AO-CAT-1', 70, 'delivered', ['created_at' => now()->subDays(2)]);
        $this->makeItem($order, $this->product, 1, 50);   // Bakery
        $this->makeItem($order, $coke, 1, 20);            // Drinks

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d&category_id={$drinks->id}")
            ->assertOk()
            ->json();

        // Only the drinks line counts: R20 of R70, one unit, one order.
        $this->assertEqualsWithDelta(20.0, $json['kpis']['revenue'], 0.001);
        $this->assertSame(1, $json['kpis']['units']);
        $this->assertSame(1, $json['kpis']['orders']);
        $this->assertSame($drinks->id, $json['meta']['category_id']);
        $this->assertCount(1, $json['categories']);
        $this->assertSame('Drinks', $json['categories'][0]['name']);
    }

    public function test_overview_collapses_sizes_of_one_garment_into_a_single_product_row(): void
    {
        $small = $this->makeProduct('Nxiba Heritage Tee — Grey / S', 'nxiba-tee-grey-s', 100, 'each');
        $large = $this->makeProduct('Nxiba Heritage Tee — Grey / L', 'nxiba-tee-grey-l', 100, 'each');
        $small->forceFill(['variant_group' => 'nxiba-heritage-tee', 'variant_label' => 'Grey / S'])->save();
        $large->forceFill(['variant_group' => 'nxiba-heritage-tee', 'variant_label' => 'Grey / L'])->save();

        $order = $this->makeOrder('AO-STYLE-1', 200, 'delivered', ['created_at' => now()->subDays(2)]);
        $this->makeItem($order, $small, 1, 100);
        $this->makeItem($order, $large, 1, 100);

        $json = $this->actingAs($this->developer)
            ->getJson("/api/operations/analytics?store_id={$this->store->id}&period=30d")
            ->assertOk()
            ->json();

        $this->assertCount(1, $json['top_products']);
        $this->assertSame('Nxiba Heritage Tee', $json['top_products'][0]['name']);
        $this->assertEqualsWithDelta(200.0, $json['top_products'][0]['revenue'], 0.001);
        $this->assertSame(2, $json['top_products'][0]['units']);
        // One order, one row — not two.
        $this->assertSame(1, $json['top_products'][0]['orders']);
    }
}
