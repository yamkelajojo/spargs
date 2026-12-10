<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductAvailabilityTest extends TestCase
{
    use RefreshDatabase;

    public function test_product_list_and_detail_only_expose_inventory_from_active_stores(): void
    {
        $category = Category::create(['name' => 'Beverages', 'slug' => 'beverages']);
        $activeStore = $this->makeStore('Active Store', 'active-store', true);
        $inactiveStore = $this->makeStore('Inactive Store', 'inactive-store', false);
        $product = Product::create([
            'category_id' => $category->id,
            'name' => 'Test Drink',
            'slug' => 'test-drink',
            'unit' => 'each',
            'price' => 5,
            'is_active' => true,
        ]);

        foreach ([$activeStore, $inactiveStore] as $store) {
            StoreProduct::create([
                'store_id' => $store->id,
                'product_id' => $product->id,
                'stock_quantity' => 5,
                'reserved_quantity' => 0,
                'is_available' => true,
            ]);
        }

        $this->getJson('/api/products?per_page=100')
            ->assertOk()
            ->assertJsonPath('data.0.store_count', 1)
            ->assertJsonPath('data.0.stores.0.slug', 'active-store');

        $this->getJson('/api/products/test-drink')
            ->assertOk()
            ->assertJsonPath('data.store_count', 1)
            ->assertJsonPath('data.stores.0.slug', 'active-store');
    }

    private function makeStore(string $name, string $slug, bool $active): Store
    {
        return Store::create([
            'name' => $name,
            'slug' => $slug,
            'address' => '1 Test Road',
            'city' => 'Kokstad',
            'province' => 'KwaZulu-Natal',
            'postal_code' => '4700',
            'phone' => '',
            'latitude' => -30.5472,
            'longitude' => 29.4244,
            'delivery_radius_km' => 10,
            'is_active' => $active,
        ]);
    }
}
