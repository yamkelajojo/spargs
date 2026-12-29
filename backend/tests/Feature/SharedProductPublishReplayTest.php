<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImageUpload;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Tests\TestCase;

class SharedProductPublishReplayTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private string $token;

    private string $originalPath;

    private string $cutoutPath;

    protected function setUp(): void
    {
        parent::setUp();

        $this->owner = User::factory()->create(['role' => UserRole::StoreOwner]);
        foreach (['North Store', 'South Store'] as $index => $name) {
            Store::create([
                'name' => $name, 'slug' => Str::slug($name), 'address' => '1 Test Road',
                'city' => 'Durban', 'province' => 'KwaZulu-Natal', 'postal_code' => '4001',
                'phone' => '0310000000', 'latitude' => -29.85, 'longitude' => 31.02,
                'delivery_radius_km' => 10, 'is_active' => true,
                'owner_id' => $index === 0 ? $this->owner->id : null,
            ]);
        }

        $this->token = Str::random(48);
        $this->originalPath = 'products/staging/'.$this->token.'.jpg';
        $this->cutoutPath = 'products/staging/'.$this->token.'-cutout.webp';
        File::ensureDirectoryExists(public_path('products/staging'));
        File::put(public_path($this->originalPath), 'test image source');
        File::put(public_path($this->cutoutPath), 'test cutout');
        ProductImageUpload::create([
            'user_id' => $this->owner->id,
            'token' => $this->token,
            'original_path' => $this->originalPath,
            'cutout_path' => $this->cutoutPath,
            'cutout_metadata' => ['width' => 100, 'height' => 100],
            'expires_at' => now()->addHour(),
        ]);
    }

    protected function tearDown(): void
    {
        File::delete([public_path($this->originalPath), public_path($this->cutoutPath)]);
        parent::tearDown();
    }

    public function test_publish_replay_returns_the_same_products_without_duplicates(): void
    {
        $category = Category::create(['name' => 'Pantry', 'slug' => 'pantry']);
        $payload = [
            'image_upload_token' => $this->token,
            'category_id' => $category->id,
            'department' => 'grocery',
            'name' => 'Rolled Oats',
            'unit' => '500 g',
            'price' => 32.50,
            'age_restricted' => false,
            'variants' => [
                ['label' => 'Original', 'barcode' => '6001234567890'],
                ['label' => 'Honey', 'barcode' => '6001234567891', 'price_override' => 35],
            ],
        ];

        $first = $this->actingAs($this->owner)
            ->postJson('/api/admin/products', $payload)
            ->assertCreated();
        $replay = $this->actingAs($this->owner)
            ->postJson('/api/admin/products', $payload)
            ->assertOk();

        $this->assertSame(
            collect($first->json('data'))->pluck('id')->all(),
            collect($replay->json('data'))->pluck('id')->all(),
        );
        $this->assertSame(2, Product::where('variant_group', $first->json('data.0.variant_group'))->count());
        $this->assertSame(4, StoreProduct::whereIn('product_id', collect($first->json('data'))->pluck('id'))->count());
        $this->assertNotNull(ProductImageUpload::where('token', $this->token)->value('published_family_id'));
    }
}
