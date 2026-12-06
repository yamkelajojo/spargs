<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Special;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class SpecialSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();

        // The launch special anchors the storefront banner while the Spargs
        // catalogue is being loaded. Product links are attached when matching
        // active products exist (none are seeded yet).
        $storeId = \App\Models\Store::query()->min('id');

        $specialData = [
            'title' => 'Spargs Launch',
            'slug' => 'spargs-launch',
            'description' => 'Everyday grocery essentials at launch prices across the Spargs range.',
            'start_date' => $now->copy()->subDays(7),
            'end_date' => $now->copy()->addDays(60),
            'is_active' => true,
            'sort_order' => 1,
            'products' => [],
        ];

        $products = $specialData['products'];
        unset($specialData['products']);
        $specialData['store_id'] = $storeId;

        // Idempotent: re-seeding must not die on the unique slug.
        $special = Special::firstOrCreate(['slug' => $specialData['slug']], $specialData);

        if ((int) $special->store_id !== (int) $storeId) {
            $special->forceFill(['store_id' => $storeId])->save();
        }

        $pivot = [];
        foreach ($products as $productName => $specialPrice) {
            $product = Product::where('name', $productName)->where('is_active', true)->first();
            if ($product) {
                $pivot[$product->id] = ['special_price' => $specialPrice];
            }
        }
        $special->products()->sync($pivot);
    }
}
