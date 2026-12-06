<?php

namespace Database\Seeders;

use App\Models\Store;
use Illuminate\Database\Seeder;

class StoreSeeder extends Seeder
{
    public function run(): void
    {
        $stores = [
            'kokstad' => [
                'name' => 'Spargs Kokstad',
                'description' => 'Supermarket, Express, fuel forecourt and Nxiba Clothing in one Kokstad hub.',
                'address' => 'Main Street, Kokstad',
                'city' => 'Kokstad',
                'province' => 'KwaZulu-Natal',
                'postal_code' => '4700',
                'latitude' => -30.5472,
                'longitude' => 29.4244,
            ],
            'kokstad-express' => [
                'name' => 'Spargs Express Kokstad',
                'description' => '24-hour convenience for early starts and late finishes.',
                'address' => 'Hope Street, Kokstad',
                'city' => 'Kokstad',
                'province' => 'KwaZulu-Natal',
                'postal_code' => '4700',
                'latitude' => -30.5455,
                'longitude' => 29.4260,
            ],
            'kokstad-fuel' => [
                'name' => 'Spargs Fuel Kokstad',
                'description' => 'Fuel forecourt and roadside convenience.',
                'address' => 'Harding Road, Kokstad',
                'city' => 'Kokstad',
                'province' => 'KwaZulu-Natal',
                'postal_code' => '4700',
                'latitude' => -30.5500,
                'longitude' => 29.4200,
            ],
        ];

        Store::query()->whereNotIn('slug', array_keys($stores))->update(['is_active' => false]);

        foreach ($stores as $slug => $details) {
            Store::updateOrCreate(
                ['slug' => $slug],
                [
                    ...$details,
                    'delivery_radius_km' => 10,
                    'phone' => '',
                    'email' => null,
                    'is_active' => true,
                ]
            );
        }
    }
}
