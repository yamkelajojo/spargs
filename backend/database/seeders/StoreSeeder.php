<?php

namespace Database\Seeders;

use App\Models\Store;
use Illuminate\Database\Seeder;

class StoreSeeder extends Seeder
{
    public function run(): void
    {
        $stores = [
            'rosebank' => [
                'name' => 'Canna Collective Rosebank',
                'description' => 'Store and member lounge at The Median, Rosebank.',
                'address' => 'The Median, 23 Cradock Ave, Rosebank',
                'city' => 'Johannesburg',
                'province' => 'Gauteng',
                'postal_code' => '2196',
                'latitude' => -26.1448,
                'longitude' => 28.0418,
            ],
            'centurion' => [
                'name' => 'Canna Collective Centurion',
                'description' => 'Store at Centurion Mall.',
                'address' => 'Mall, 1269 Gordon Hood Rd, Centurion Central, Centurion',
                'city' => 'Centurion',
                'province' => 'Gauteng',
                'postal_code' => '0157',
                'latitude' => -25.8575,
                'longitude' => 28.1869,
            ],
            'bedford-centre' => [
                'name' => 'Canna Collective Bedford Centre',
                'description' => 'Ground level, opposite Woolworths, Bedford Centre.',
                'address' => 'Ground Level, Opposite Woolworths, Van Der Linde Rd, Bedford Gardens',
                'city' => 'Germiston',
                'province' => 'Gauteng',
                'postal_code' => '2007',
                'latitude' => -26.187557,
                'longitude' => 28.12573,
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
