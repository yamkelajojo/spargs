<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\FuelPrice;
use App\Models\Product;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NxibaAndFuelTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalogue_can_be_scoped_to_the_nxiba_department(): void
    {
        $grocery = Category::create(['name' => 'Bakery', 'slug' => 'bakery']);
        $nxiba = Category::create(['name' => 'Nxiba Tops', 'slug' => 'nxiba-tops']);

        $this->makeProduct($grocery, 'Bread', 'bread', 'grocery');
        $this->makeProduct($nxiba, 'Nxiba Tee', 'nxiba-tee', 'nxiba');

        $this->getJson('/api/products?department=nxiba&per_page=100')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'nxiba-tee');
    }

    public function test_nxiba_product_detail_exposes_variant_siblings_with_stock(): void
    {
        $category = Category::create(['name' => 'Nxiba Tops', 'slug' => 'nxiba-tops']);
        $store = $this->makeStore();

        $medium = $this->makeProduct($category, 'Nxiba Tee M', 'nxiba-tee-m', 'nxiba', [
            'variant_group' => 'nxiba-tee',
            'variant_label' => 'Navy / M',
        ]);
        $large = $this->makeProduct($category, 'Nxiba Tee L', 'nxiba-tee-l', 'nxiba', [
            'variant_group' => 'nxiba-tee',
            'variant_label' => 'Navy / L',
        ]);

        foreach ([$medium, $large] as $product) {
            StoreProduct::create([
                'store_id' => $store->id,
                'product_id' => $product->id,
                'stock_quantity' => 5,
                'reserved_quantity' => 0,
                'is_available' => true,
            ]);
        }

        $this->getJson('/api/products/nxiba-tee-m')
            ->assertOk()
            ->assertJsonPath('data.variant_label', 'Navy / M')
            ->assertJsonCount(2, 'data.variants')
            ->assertJsonPath('data.variants.0.slug', 'nxiba-tee-m')
            ->assertJsonPath('data.variants.1.slug', 'nxiba-tee-l')
            ->assertJsonPath('data.variants.1.in_stock', true);
    }

    public function test_fuel_price_board_returns_active_grades_for_the_station(): void
    {
        $store = $this->makeStore('Spargs Fuel Kokstad', 'kokstad-fuel', [
            'trading_hours' => ['monday' => '06:00-21:00'],
        ]);

        FuelPrice::create(['store_id' => $store->id, 'grade' => '95', 'label' => 'Unleaded 95', 'price_cents' => 2299, 'sort_order' => 2, 'is_active' => true]);
        FuelPrice::create(['store_id' => $store->id, 'grade' => 'paraffin', 'label' => 'Paraffin', 'price_cents' => 1849, 'sort_order' => 5, 'is_active' => true]);
        FuelPrice::create(['store_id' => $store->id, 'grade' => 'retired', 'label' => 'Retired Grade', 'price_cents' => 1, 'sort_order' => 9, 'is_active' => false]);

        $this->getJson('/api/fuel/prices')
            ->assertOk()
            ->assertJsonPath('data.store.slug', 'kokstad-fuel')
            ->assertJsonPath('data.store.trading_hours.monday', '06:00-21:00')
            ->assertJsonCount(2, 'data.grades')
            ->assertJsonPath('data.grades.0.label', 'Unleaded 95')
            ->assertJsonPath('data.grades.1.label', 'Paraffin')
            ->assertJsonPath('data.grades.1.price_per_litre', 18.49);
    }

    public function test_fuel_price_board_404s_when_the_station_does_not_exist(): void
    {
        $this->makeStore('Other Fuel', 'other-fuel');

        $this->getJson('/api/fuel/prices')->assertNotFound();
    }

    private function makeProduct(Category $category, string $name, string $slug, string $department, array $extra = []): Product
    {
        return Product::create([
            'category_id' => $category->id,
            'name' => $name,
            'slug' => $slug,
            'department' => $department,
            'unit' => 'each',
            'price' => 10,
            'is_active' => true,
            ...$extra,
        ]);
    }

    private function makeStore(string $name = 'Spargs Kokstad', string $slug = 'kokstad', array $extra = []): Store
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
            'is_active' => true,
            ...$extra,
        ]);
    }
}
