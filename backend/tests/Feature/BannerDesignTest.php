<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\BannerCreative;
use App\Models\Category;
use App\Models\Product;
use App\Models\Special;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * New-format (engine design) banners: validation, live product resolution,
 * linked-sale CTA normalisation and anonymous view/click counters.
 */
class BannerDesignTest extends TestCase
{
    use RefreshDatabase;

    private User $developer;

    private Product $apples;

    private Product $bread;

    protected function setUp(): void
    {
        parent::setUp();

        $this->developer = User::factory()->create([
            'name' => 'Dev', 'email' => 'dev-design@example.com',
            'role' => UserRole::Developer, 'is_active' => true,
        ]);

        $category = Category::firstOrCreate(['slug' => 'fresh'], ['name' => 'Fresh']);

        $this->apples = Product::firstOrCreate(
            ['slug' => 'apples'],
            ['name' => 'Apples', 'category_id' => $category->id, 'unit' => 'kg', 'price' => 20.00, 'is_active' => true],
        );
        $this->bread = Product::firstOrCreate(
            ['slug' => 'bread'],
            ['name' => 'Bread', 'category_id' => $category->id, 'unit' => 'loaf', 'price' => 15.00, 'is_active' => true],
        );
    }

    private function designPayload(array $overrides = []): array
    {
        return array_merge([
            'template' => 'sunlit-market',
            'eyebrow' => 'Market day',
            'title' => 'Fresh picks, low prices',
            'subtitle' => 'Picked for the week ahead.',
            'badge' => ['value' => 'Up to 25% off', 'label' => 'selected items'],
            'badgeMode' => 'auto',
            'dates' => ['start' => now()->toDateString(), 'end' => now()->addWeek()->toDateString()],
            'cta' => ['label' => 'Shop fresh', 'href' => '/products'],
            'productIds' => [$this->apples->id, $this->bread->id],
            'showPrices' => true,
        ], $overrides);
    }

    public function test_developer_can_create_and_update_a_design_banner(): void
    {
        $response = $this->actingAs($this->developer)
            ->postJson('/api/admin/banners', [
                'name' => 'Fresh week',
                'status' => 'published',
                'design' => $this->designPayload(),
            ])
            ->assertCreated()
            ->assertJsonPath('data.format', 'design')
            ->assertJsonPath('data.design.template', 'sunlit-market')
            ->assertJsonPath('data.slides', []);

        $id = $response->json('data.id');
        $this->assertCount(2, $response->json('data.design.products'));
        $this->assertSame('Apples', $response->json('data.design.products.0.name'));

        $this->actingAs($this->developer)
            ->putJson("/api/admin/banners/{$id}", [
                'name' => 'Fresh week 2',
                'design' => $this->designPayload(['title' => 'New title']),
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Fresh week 2')
            ->assertJsonPath('data.design.title', 'New title');
    }

    public function test_design_validation_rejects_unknown_template_and_too_many_products(): void
    {
        $this->actingAs($this->developer)
            ->postJson('/api/admin/banners', [
                'name' => 'Bad',
                'status' => 'draft',
                'design' => $this->designPayload([
                    'template' => 'not-a-template',
                    'productIds' => array_fill(0, 8, $this->apples->id),
                ]),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['design.template', 'design.productIds']);
    }

    public function test_design_banner_without_title_or_products_is_rejected(): void
    {
        $this->actingAs($this->developer)
            ->postJson('/api/admin/banners', [
                'name' => 'Bad',
                'status' => 'draft',
                'design' => $this->designPayload(['title' => '', 'productIds' => []]),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['design.title', 'design.productIds']);
    }

    public function test_public_feed_resolves_live_product_prices_for_design_banners(): void
    {
        $this->actingAs($this->developer)
            ->postJson('/api/admin/banners', [
                'name' => 'Fresh week',
                'status' => 'published',
                'design' => $this->designPayload(),
            ])
            ->assertCreated();

        // A product-level sale price must flow through to the banner product
        // without touching the banner itself.
        $this->apples->update(['sale_price' => 12.00]);

        $this->getJson('/api/banners')
            ->assertOk()
            ->assertJsonPath('data.0.format', 'design')
            ->assertJsonPath('data.0.design.products.0.id', $this->apples->id)
            ->assertJsonPath('data.0.design.products.0.price', 12)
            ->assertJsonPath('data.0.design.products.0.was', 20)
            ->assertJsonPath('data.0.design.products.1.price', 15)
            ->assertJsonPath('data.0.design.products.1.was', null);
    }

    public function test_design_banner_linked_to_sale_gets_sale_cta_and_sale_price(): void
    {
        $store = Store::create([
            'name' => 'Store', 'slug' => 'store-design', 'address' => 'a', 'city' => 'Durban',
            'province' => 'KZN', 'postal_code' => '4001', 'phone' => '0310000000',
            'latitude' => -29.85, 'longitude' => 31.02, 'delivery_radius_km' => 10, 'is_active' => true,
        ]);
        $sale = Special::create([
            'title' => 'Apple week', 'slug' => 'apple-week', 'store_id' => $store->id,
            'start_date' => now()->subDay()->toDateString(), 'end_date' => now()->addWeek()->toDateString(),
            'is_active' => true,
        ]);
        $sale->products()->attach($this->apples->id, ['special_price' => 10.00]);

        $response = $this->actingAs($this->developer)
            ->postJson('/api/admin/banners', [
                'name' => 'Apple week banner',
                'status' => 'published',
                'special_id' => $sale->id,
                'design' => $this->designPayload(['cta' => ['label' => 'Shop the sale', 'href' => '/somewhere-else']]),
            ])
            ->assertCreated()
            ->assertJsonPath('data.design.cta.href', '/specials/apple-week')
            ->assertJsonPath('data.design.products.0.price', 10)
            ->assertJsonPath('data.design.products.0.was', 20);
    }

    public function test_anonymous_view_and_click_counters_increment(): void
    {
        $banner = BannerCreative::create([
            'name' => 'Fresh week',
            'created_by' => $this->developer->id,
            'status' => 'published',
            'slides' => [],
            'design' => $this->designPayload(),
        ]);

        $this->postJson("/api/banners/{$banner->id}/event", ['type' => 'view'])
            ->assertOk()
            ->assertJsonPath('data.views', 1)
            ->assertJsonPath('data.clicks', 0);

        $this->postJson("/api/banners/{$banner->id}/event", ['type' => 'click'])
            ->assertOk()
            ->assertJsonPath('data.views', 1)
            ->assertJsonPath('data.clicks', 1);

        $this->postJson("/api/banners/{$banner->id}/event", ['type' => 'other'])
            ->assertStatus(422);

        $this->assertSame(1, (int) $banner->fresh()->views);
        $this->assertSame(1, (int) $banner->fresh()->clicks);
    }

    public function test_draft_banner_does_not_accept_events(): void
    {
        $banner = BannerCreative::create([
            'name' => 'Draft',
            'created_by' => $this->developer->id,
            'status' => 'draft',
            'slides' => [],
            'design' => $this->designPayload(),
        ]);

        $this->postJson("/api/banners/{$banner->id}/event", ['type' => 'view'])->assertNotFound();
    }
}
