<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\ProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductionSeederSafetyTest extends TestCase
{
    use RefreshDatabase;

    public function test_production_database_seed_creates_catalogue_without_demo_data_or_stock(): void
    {
        $existingStore = Store::create([
            'name' => 'Existing Store',
            'slug' => 'existing-store',
            'address' => '1 Existing Road',
            'city' => 'Durban',
            'province' => 'KwaZulu-Natal',
            'postal_code' => '4001',
            'phone' => '',
            'latitude' => -29.85,
            'longitude' => 31.02,
            'delivery_radius_km' => 10,
            'is_active' => true,
        ]);
        $this->app['env'] = 'production';

        $this->runSeeder(DatabaseSeeder::class);

        $this->assertGreaterThan(0, Product::query()->where('is_active', true)->count());
        $this->assertSame(0, User::count());
        $this->assertSame(0, Order::count());
        $this->assertSame(0, StoreProduct::count());
        $this->assertTrue($existingStore->fresh()->is_active);
    }

    public function test_production_product_seed_preserves_existing_product_values_and_does_not_create_stock(): void
    {
        $this->app['env'] = 'production';
        $this->runSeeder(CategorySeeder::class);

        $category = Category::where('slug', 'beverages')->firstOrFail();
        $product = Product::create([
            'category_id' => $category->id,
            'name' => 'Manually Maintained Product',
            'slug' => 'banting-revolution-lime-flavoured-cordial-48ml',
            'image' => 'products/manual-image.jpg',
            'unit' => 'each',
            'price' => 99.99,
            'is_active' => false,
        ]);

        $this->runSeeder(ProductSeeder::class);

        $product->refresh();
        $this->assertSame('Manually Maintained Product', $product->name);
        $this->assertSame('products/manual-image.jpg', $product->image);
        $this->assertSame('99.99', $product->price);
        $this->assertFalse($product->is_active);
        $this->assertSame(0, StoreProduct::where('product_id', $product->id)->count());
    }

    public function test_production_category_seed_deactivates_only_products_in_legacy_categories(): void
    {
        $this->app['env'] = 'production';
        $legacyCategory = Category::create(['name' => 'Legacy', 'slug' => 'legacy']);
        $catalogueCategory = Category::create(['name' => 'Beverages', 'slug' => 'beverages']);
        $legacyProduct = Product::create([
            'category_id' => $legacyCategory->id,
            'name' => 'Legacy Product',
            'slug' => 'legacy-product',
            'unit' => 'each',
            'price' => 5,
            'is_active' => true,
        ]);
        $catalogueProduct = Product::create([
            'category_id' => $catalogueCategory->id,
            'name' => 'Catalogue Product',
            'slug' => 'catalogue-product',
            'unit' => 'each',
            'price' => 5,
            'is_active' => true,
        ]);

        $this->runSeeder(CategorySeeder::class);

        $this->assertFalse($legacyProduct->fresh()->is_active);
        $this->assertTrue($catalogueProduct->fresh()->is_active);
    }

    private function runSeeder(string $seederClass): void
    {
        app($seederClass)->setContainer($this->app)->run();
    }
}
