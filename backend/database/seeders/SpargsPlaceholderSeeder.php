<?php

namespace App\Database\Seeders;

use App\Models\Category;
use App\Models\FuelPrice;
use App\Models\Order;
use App\Models\PaymentIntent;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Service;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SpargsPlaceholderSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Services
        $services = Service::firstOrCreate(['key' => 'grocery'], ['name' => 'Groceries', 'description' => 'Core grocery catalogue']);
        Service::firstOrCreate(['key' => 'express'], ['name' => '24-hour Express', 'description' => 'Hot food, coffee & late-night essentials']);
        Service::firstOrCreate(['key' => 'nxiba'], ['name' => 'Nxiba Clothing', 'description' => 'Eastern Cape seasonal clothing']);
        Service::firstOrCreate(['key' => 'fuel'], ['name' => 'Spargs Fuel', 'description' => 'Forecourt information and convenience pre-order']);
        Service::firstOrCreate(['key' => 'homeware'], ['name' => 'Homeware', 'description' => 'Larger-format stores only']);

        // 2. Stores (Kokstad hub active; others inactive)
        // Kokstad coordinates (-30.5472, 29.4244) — consistent across store seeder,
        // frontend, mobile, and tests.
        $kokstad = Store::firstOrCreate(
            ['slug' => 'kokstad'],
            [
                'name' => 'Spargs Kokstad Hub',
                'owner_id' => User::where('email', 'dev@spargs.co.za')->first()?->id ?? 1,
                'address' => '123 Main St, Kokstad, KZN',
                'latitude' => -30.5472, // Kokstad latitude
                'longitude' => 29.4244, // Kokstad longitude
                'delivery_radius_km' => 15.0,
                'trading_hours' => ['open' => '06:00', 'close' => '22:00'],
                'is_active' => true,
                'services' => ['grocery', 'express', 'nxiba', 'fuel'],
                'is_24_hour' => true,
                'supports_delivery' => true,
                'supports_pickup' => true,
                'fuel_station_config' => ['pump_count' => 8, 'forecourt_open' => true],
                'last_service_sync' => now(),
            ]
        );

        // Seed service pivot
        $kokstad->enabledServices()->syncWithoutDetaching([
            $services->where('key', 'grocery')->first()->id => ['config' => []],
            $services->where('key', 'express')->first()->id => ['config' => ['counter_pickup' => true]],
            $services->where('key', 'nxiba')->first()->id => ['config' => []],
            $services->where('key', 'fuel')->first()->id => ['config' => ['pump_pickup' => true]],
        ]);

        // Other stores (inactive)
        Store::firstOrCreate(
            ['slug' => 'mthatha-kei'],
            [
                'name' => 'Spargs Mthatha Kei',
                'owner_id' => 1,
                'address' => 'Kei St, Mthatha',
                'latitude' => -31.59,
                'longitude' => 28.78,
                'delivery_radius_km' => 10.0,
                'trading_hours' => ['open' => '07:00', 'close' => '19:00'],
                'is_active' => false,
                'services' => ['grocery'],
                'is_24_hour' => false,
                'supports_delivery' => true,
                'supports_pickup' => true,
                'fuel_station_config' => null,
                'last_service_sync' => now(),
            ]
        );

        // 3. Categories (keep existing or add Spargs ones)
        Category::firstOrCreate(['slug' => 'grocery-bakery'], ['name' => 'Bakery', 'department' => 'grocery']);
        Category::firstOrCreate(['slug' => 'nxiba-mens'], ['name' => 'Mens Clothing', 'department' => 'nxiba']);

        // 4. Products (Placeholder data_source=placeholder)
        $product = Product::firstOrCreate(
            ['slug' => 'placeholder-grocery-bread'],
            [
                'category_id' => Category::where('slug', 'grocery-bakery')->first()?->id ?? 1,
                'name' => 'Spargs Placeholder Bread',
                'description' => 'Freshly baked placeholder bread (replace with real Spargs data)',
                'price' => 15.99,
                'department' => 'grocery',
                'express_available' => true,
                'data_source' => 'placeholder',
                'images' => ['/images/placeholders/grocery.svg'],
                'tags' => ['placeholder', 'bakery'],
                'is_featured' => true,
                'is_active' => true,
                'sort_order' => 1,
            ]
        );

        // Variants for Nxiba
        $nxibaProduct = Product::firstOrCreate(
            ['slug' => 'placeholder-nxiba-shirt'],
            [
                'category_id' => Category::where('slug', 'nxiba-mens')->first()?->id ?? 1,
                'name' => 'Spargs Placeholder Shirt',
                'description' => 'Placeholder Nxiba shirt (replace with real Spargs data)',
                'price' => 199.00,
                'department' => 'nxiba',
                'express_available' => false,
                'data_source' => 'placeholder',
                'images' => ['/images/placeholders/nxiba.svg'],
                'tags' => ['placeholder', 'nxiba'],
                'is_featured' => false,
                'is_active' => true,
                'sort_order' => 1,
            ]
        );

        ProductVariant::firstOrCreate(
            ['product_id' => $nxibaProduct->id, 'sku' => 'NX-SHIRT-L-BLU'],
            ['size' => 'L', 'colour' => 'Blue', 'barcode' => '0000000000001', 'price_delta' => 0.00]
        );

        // 5. StoreProduct stock
        StoreProduct::firstOrCreate(
            ['store_id' => $kokstad->id, 'product_id' => $product->id],
            ['stock_quantity' => 100, 'reserved_quantity' => 0, 'is_available' => true, 'price_override' => null]
        );

        // 6. Fuel prices (Petrol, Diesel, Paraffin)
        FuelPrice::firstOrCreate(
            ['store_id' => $kokstad->id, 'grade' => 'petrol_93', 'effective_at' => now()],
            ['price_cents' => 2250]
        );
        FuelPrice::firstOrCreate(
            ['store_id' => $kokstad->id, 'grade' => 'petrol_95', 'effective_at' => now()],
            ['price_cents' => 2350]
        );
        FuelPrice::firstOrCreate(
            ['store_id' => $kokstad->id, 'grade' => 'diesel', 'effective_at' => now()],
            ['price_cents' => 2450]
        );
        FuelPrice::firstOrCreate(
            ['store_id' => $kokstad->id, 'grade' => 'paraffin', 'effective_at' => now()],
            ['price_cents' => 1850]
        );

        $this->command->info('Spargs placeholder seed completed (Kokstad hub + placeholder catalogue + fuel/paraffin). Kokstad coordinates (-30.5472, 29.4244) set.');
    }
}
