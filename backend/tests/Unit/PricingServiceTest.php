<?php

namespace Tests\Unit;

use App\Models\Category;
use App\Models\Product;
use App\Models\Special;
use App\Models\Store;
use App\Services\PricingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PricingServiceTest extends TestCase
{
    use RefreshDatabase;

    private PricingService $pricing;

    private Category $category;

    protected function setUp(): void
    {
        parent::setUp();

        $this->pricing = new PricingService;
        $this->category = Category::create(['name' => 'Pricing Cat', 'slug' => 'pricing-cat']);
    }

    private function makeProduct(float $price, ?float $sale = null): Product
    {
        return Product::create([
            'category_id' => $this->category->id,
            'name' => 'P '.uniqid(),
            'slug' => 'p-'.uniqid(),
            'unit' => 'each',
            'price' => $price,
            'sale_price' => $sale,
            'is_active' => true,
        ]);
    }

    public function test_base_price_when_no_deals(): void
    {
        $product = $this->makeProduct(20.00);

        $this->assertSame(20.0, $this->pricing->effectivePrice($product));
    }

    public function test_sale_price_wins_when_below_base(): void
    {
        $product = $this->makeProduct(20.00, 15.00);

        $this->assertSame(15.0, $this->pricing->effectivePrice($product));
    }

    public function test_sale_price_above_base_never_overcharges(): void
    {
        // A mistyped admin edit (sale_price > price) must not raise the price.
        $product = $this->makeProduct(20.00, 25.00);

        $this->assertSame(20.0, $this->pricing->effectivePrice($product));
    }

    public function test_special_pivot_price_is_honoured(): void
    {
        $product = $this->makeProduct(20.00);
        $special = Special::create([
            'title' => 'Deal', 'slug' => 'deal-'.uniqid(),
            'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true,
        ]);
        $special->products()->attach($product->id, ['special_price' => 12.00]);
        $product->load('specials');

        $this->assertSame(12.0, $this->pricing->effectivePrice($product, $product->specials));
    }

    public function test_special_price_above_base_never_overcharges(): void
    {
        $product = $this->makeProduct(20.00);
        $special = Special::create([
            'title' => 'Bad Deal', 'slug' => 'bad-'.uniqid(),
            'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true,
        ]);
        $special->products()->attach($product->id, ['special_price' => 30.00]);
        $product->load('specials');

        $this->assertSame(20.0, $this->pricing->effectivePrice($product, $product->specials));
    }

    public function test_best_deal_wins_between_sale_price_and_specials(): void
    {
        // One pricing rule: the shopper pays the lowest applicable price.
        // A product-level sale_price must never shadow a cheaper collection
        // special (the two discount mechanisms don't compete).
        $product = $this->makeProduct(20.00, 18.00);
        $special = Special::create([
            'title' => 'Cheaper', 'slug' => 'cheaper-'.uniqid(),
            'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true,
        ]);
        $special->products()->attach($product->id, ['special_price' => 14.00]);
        $product->load('specials');

        $this->assertSame(14.0, $this->pricing->effectivePrice($product, $product->specials));
    }

    private function makeStore(string $name): Store
    {
        return Store::create([
            'name' => $name,
            'slug' => 'pricing-store-'.uniqid(),
            'address' => '1 Test Road',
            'city' => 'Kokstad',
            'province' => 'KwaZulu-Natal',
            'postal_code' => '4700',
            'phone' => '+27 39 000 0000',
            'latitude' => '-30.5472',
            'longitude' => '29.4240',
            'delivery_radius_km' => 20,
            'is_active' => true,
        ]);
    }

    public function test_store_owned_special_only_applies_at_that_store(): void
    {
        $storeA = $this->makeStore('Store A');
        $storeB = $this->makeStore('Store B');

        $product = $this->makeProduct(20.00);
        $special = Special::create([
            'store_id' => $storeA->id,
            'title' => 'A-only Deal', 'slug' => 'a-deal-'.uniqid(),
            'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true,
        ]);
        $special->products()->attach($product->id, ['special_price' => 12.00]);
        $product->load('specials');

        $this->assertSame(12.0, $this->pricing->effectivePrice($product, $product->specials, $storeA->id));
        $this->assertSame(20.0, $this->pricing->effectivePrice($product, $product->specials, $storeB->id), 'another store must not inherit the deal');
        // No store context: a store-owned deal is not a price anyone can
        // claim, so only chain-wide deals apply.
        $this->assertSame(20.0, $this->pricing->effectivePrice($product, $product->specials));
    }

    public function test_chain_wide_special_applies_at_every_store(): void
    {
        $store = $this->makeStore('Any Store');

        $product = $this->makeProduct(20.00);
        $special = Special::create([
            'store_id' => null,
            'title' => 'Chain Deal', 'slug' => 'chain-deal-'.uniqid(),
            'start_date' => now()->subDay(), 'end_date' => now()->addDay(), 'is_active' => true,
        ]);
        $special->products()->attach($product->id, ['special_price' => 15.00]);
        $product->load('specials');

        $this->assertSame(15.0, $this->pricing->effectivePrice($product, $product->specials, $store->id));
    }
}
