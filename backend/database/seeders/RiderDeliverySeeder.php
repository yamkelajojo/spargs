<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RiderDeliverySeeder extends Seeder
{
    private const DISTRICTS = [
        'Kokstad Central' => ['lat' => -30.5472, 'lng' => 29.4244],
        'Bhongweni' => ['lat' => -30.5360, 'lng' => 29.4130],
        'Horseshoe' => ['lat' => -30.5580, 'lng' => 29.4350],
        'Mount Currie' => ['lat' => -30.5530, 'lng' => 29.4090],
        'Extension 7' => ['lat' => -30.5390, 'lng' => 29.4300],
        'Kokstad North' => ['lat' => -30.5320, 'lng' => 29.4220],
        'Kokstad South' => ['lat' => -30.5620, 'lng' => 29.4260],
        'Kokstad East' => ['lat' => -30.5450, 'lng' => 29.4380],
    ];

    public function run(): void
    {
        if (DB::table('rider_deliveries')->exists()) {
            $this->command?->info('Rider deliveries already seeded; skipping.');

            return;
        }

        $riderIds = DB::table('riders')->pluck('id')->toArray();
        $orderIds = DB::table('orders')
            ->where('status', 'delivered')
            ->whereNotNull('rider_id')
            ->pluck('id')
            ->toArray();

        if (empty($riderIds) || empty($orderIds)) {
            $this->command?->warn('Skipped RiderDeliverySeeder: no riders or delivered orders found.');

            return;
        }

        $this->command?->info('Seeding rider delivery data...');

        $deliveries = [];
        foreach ($orderIds as $orderId) {
            $district = self::DISTRICTS[array_rand(self::DISTRICTS)];
            $distance = mt_rand(1500, 12000) / 1000; // 1.5–12 km
            $deliveryMinutes = max(10, (int) ($distance * 3 + mt_rand(5, 20))); // ~20 km/h avg

            $deliveries[] = [
                'order_id' => $orderId,
                'distance_km' => round($distance, 2),
                'delivery_minutes' => $deliveryMinutes,
                'delivery_lat' => $district['lat'] + (mt_rand(-20, 20) / 1000),
                'delivery_lng' => $district['lng'] + (mt_rand(-20, 20) / 1000),
                'created_at' => now()->subDays(rand(0, 29)),
            ];
        }

        DB::table('rider_deliveries')->insert($deliveries);

        $this->command?->info('Created '.count($deliveries).' rider delivery records.');
    }
}
