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

        // The launch special covers the new Canna Collective members' range at
        // member prices. Grocery specials (Winter Warmers, Braai Season, …)
        // are retired along with the grocery catalogue.
        $storeId = \App\Models\Store::query()->min('id');

        $specialData = [
            'title' => "Founder's Drop",
            'slug' => 'founders-drop',
            'description' => "The Canna Collective members' range at launch prices — cannabis edibles, drinks and oils for registered members only.",
            'start_date' => $now->copy()->subDays(7),
            'end_date' => $now->copy()->addDays(60),
            'is_active' => true,
            'sort_order' => 1,
            'products' => [
                'Cannalicious Choc Chip Cookies' => 120.00,
                'Cannalicious Choc Chip Cookies 20mg' => 80.00,
                'Cannalicious Spicy Pecan Cookies' => 120.00,
                'Sodaze Watermelon Gummies' => 90.00,
                'Sodaze Tropical Gummies' => 180.00,
                'Sodaze Berry Haze Soda' => 180.00,
                'Sodaze Blueberry Lemonade Soda' => 180.00,
                'Sodaze Cherry Pop Soda' => 180.00,
                'Sodaze Lemon Meringue Soda' => 180.00,
                'Sodaze Orange Cream Soda' => 180.00,
                'Sodaze Tropical Punch Soda' => 180.00,
                'Taste of Cannabis RELAX CBD Oil' => 380.00,
            ],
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
