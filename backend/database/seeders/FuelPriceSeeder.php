<?php

namespace Database\Seeders;

use App\Models\FuelPrice;
use App\Models\Store;
use Illuminate\Database\Seeder;

/**
 * Forecourt price board for the Kokstad fuel store. Prices are sample values
 * in cents and are replaced by real forecourt prices by slug/grade; in
 * production an existing row is never overwritten.
 */
class FuelPriceSeeder extends Seeder
{
    public function run(): void
    {
        $production = app()->environment('production');
        $store = Store::where('slug', 'kokstad-fuel')->first();

        if ($store === null) {
            return;
        }

        $grades = [
            ['grade' => '93', 'label' => 'Unleaded 93', 'price_cents' => 2249, 'sort_order' => 1],
            ['grade' => '95', 'label' => 'Unleaded 95', 'price_cents' => 2299, 'sort_order' => 2],
            ['grade' => 'diesel-50', 'label' => 'Diesel 50ppm', 'price_cents' => 2179, 'sort_order' => 3],
            ['grade' => 'diesel-500', 'label' => 'Diesel 500ppm', 'price_cents' => 2149, 'sort_order' => 4],
            // The forecourt also pumps paraffin (illuminating kerosene).
            ['grade' => 'paraffin', 'label' => 'Paraffin', 'price_cents' => 1849, 'sort_order' => 5],
        ];

        foreach ($grades as $grade) {
            $attributes = [
                ...$grade,
                'effective_at' => now(),
                'is_active' => true,
            ];

            if ($production) {
                FuelPrice::firstOrCreate(
                    ['store_id' => $store->id, 'grade' => $grade['grade']],
                    $attributes
                );
            } else {
                FuelPrice::updateOrCreate(
                    ['store_id' => $store->id, 'grade' => $grade['grade']],
                    $attributes
                );
            }
        }
    }
}
