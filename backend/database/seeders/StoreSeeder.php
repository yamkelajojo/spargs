<?php

namespace Database\Seeders;

use App\Models\Store;
use Illuminate\Database\Seeder;

class StoreSeeder extends Seeder
{
    public function run(): void
    {
        $production = app()->environment('production');
        $stores = [
            'kokstad' => [
                'name' => 'Spargs Kokstad',
                'services' => ['grocery', 'nxiba'],
                'description' => 'Supermarket, fuel forecourt and Nxiba Clothing in one Kokstad hub.',
                'address' => 'Main Street, Kokstad',
                'city' => 'Kokstad',
                'province' => 'KwaZulu-Natal',
                'postal_code' => '4700',
                'latitude' => -30.5472,
                'longitude' => 29.4244,
                'trading_hours' => [
                    'monday' => '08:00-20:00',
                    'tuesday' => '08:00-20:00',
                    'wednesday' => '08:00-20:00',
                    'thursday' => '08:00-20:00',
                    'friday' => '08:00-20:00',
                    'saturday' => '08:00-20:00',
                    'sunday' => '09:00-18:00',
                ],
            ],
            'kokstad-fuel' => [
                'name' => 'Spargs Fuel Kokstad',
                'services' => ['fuel'],
                'description' => 'Fuel forecourt and roadside convenience.',
                'address' => 'Harding Road, Kokstad',
                'city' => 'Kokstad',
                'province' => 'KwaZulu-Natal',
                'postal_code' => '4700',
                'latitude' => -30.5500,
                'longitude' => 29.4200,
                'trading_hours' => [
                    'monday' => '06:00-21:00',
                    'tuesday' => '06:00-21:00',
                    'wednesday' => '06:00-21:00',
                    'thursday' => '06:00-21:00',
                    'friday' => '06:00-21:00',
                    'saturday' => '06:00-21:00',
                    'sunday' => '07:00-20:00',
                ],
            ],
        ];

        if (! $production) {
            Store::query()->whereNotIn('slug', array_keys($stores))->update(['is_active' => false]);
        }

        foreach ($stores as $slug => $details) {
            $attributes = [
                ...$details,
                'delivery_radius_km' => 10,
                'phone' => '',
                'email' => null,
                'is_active' => true,
            ];

            if ($production) {
                Store::firstOrCreate(['slug' => $slug], $attributes);
            } else {
                Store::updateOrCreate(['slug' => $slug], $attributes);
            }
        }
    }
}
