<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class OrderSeeder extends Seeder
{
    private const STATUSES = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];

    private const STATUS_WEIGHTS = [5, 10, 10, 10, 60, 5];

    private const PAYMENT_STATUSES = ['pending', 'paid', 'refunded'];

    private const DELIVERY_ADDRESSES = [
        '12 Main Street, Kokstad',
        '45 Hope Street, Kokstad',
        '78 St John Street, Kokstad',
        '123 Mason Street, Kokstad',
        '456 Buxton Street, Kokstad',
        '789 Grant Street, Kokstad',
        '321 Railway Street, Kokstad',
        '654 Adam Kok Road, Kokstad',
        '988 Station Road, Kokstad',
        '147 R61, Kokstad',
        '258 Bhongweni Road, Kokstad',
        '369 Mount Currie Road, Kokstad',
    ];

    public function run(): void
    {
        // Bulk demo data with fixed order numbers — only seed once.
        if (DB::table('orders')->exists()) {
            $this->command?->info('Orders already seeded; skipping.');

            return;
        }

        $storeIds = DB::table('stores')->pluck('id')->toArray();
        $productIds = DB::table('products')->pluck('id')->toArray();
        $products = DB::table('products')->select('id', 'name', 'image', 'unit', 'slug')->get()->keyBy('id');
        // Riders belong to a store: an order is never carried by a rider from
        // another store's fleet.
        $ridersByStore = DB::table('riders')->select('id', 'store_id')->get()->groupBy('store_id');
        $customerIds = DB::table('users')->where('role', 'customer')->pluck('id')->toArray();

        if (empty($storeIds) || empty($productIds)) {
            $this->command?->warn('Skipped OrderSeeder: no stores or products found. Run StoreSeeder and ProductSeeder first.');

            return;
        }

        if (empty($customerIds)) {
            $this->createCustomers(20);
            $customerIds = DB::table('users')->where('role', 'customer')->pluck('id')->toArray();
        }

        $orderCount = rand(500, 1000);
        $this->command?->info("Seeding {$orderCount} orders over 30 days...");

        $orderItems = [];
        $orderSeq = 0;

        for ($day = 0; $day < 30; $day++) {
            $date = Carbon::now()->subDays(29 - $day);
            $isWeekend = $date->isSaturday() || $date->isSunday();
            $dailyCount = $isWeekend ? rand(40, 60) : rand(25, 45);

            for ($i = 0; $i < $dailyCount && $orderSeq < $orderCount; $i++) {
                $hour = $this->weightedHour();
                $minute = rand(0, 59);
                $createdAt = $date->copy()->hour($hour)->minute($minute);
                if ($createdAt->gt(Carbon::now()->subMinutes(5))) {
                    $createdAt = Carbon::now()->subMinutes(rand(10, 240));
                }

                $storeId = $storeIds[array_rand($storeIds)];
                $customerId = $customerIds[array_rand($customerIds)];
                $status = $this->weightedRandom(self::STATUSES, self::STATUS_WEIGHTS);

                // Demo data must be as honest as the live metrics: nothing sits
                // "preparing" or "out for delivery" for weeks. Anything from an
                // older day has long been delivered.
                if (in_array($status, ['pending', 'confirmed', 'preparing', 'out_for_delivery'], true)
                    && $createdAt->lt(Carbon::now()->subHours(6))) {
                    $status = 'delivered';
                }

                $paymentStatus = $status === 'cancelled' ? 'refunded' : ($status === 'delivered' ? 'paid' : 'pending');

                $address = self::DELIVERY_ADDRESSES[array_rand(self::DELIVERY_ADDRESSES)];

                // Build the items FIRST and derive the money from them: a
                // seeded order whose total disagrees with its own lines
                // teaches bad numbers to anyone demoing the app.
                $itemCount = rand(1, 8);
                $usedProducts = [];
                $itemDrafts = [];
                $subtotal = 0.0;
                for ($j = 0; $j < $itemCount; $j++) {
                    do {
                        $productId = $productIds[array_rand($productIds)];
                    } while (in_array($productId, $usedProducts));

                    $usedProducts[] = $productId;
                    $quantity = rand(1, 4);
                    $unitPrice = round($this->gaussianRandom(45, 20, 10, 200), 2);
                    $lineTotal = round($unitPrice * $quantity, 2);
                    $subtotal += $lineTotal;
                    $product = $products[$productId] ?? null;

                    $itemDrafts[] = [
                        'product_id' => $productId,
                        'quantity' => $quantity,
                        'unit_price' => $unitPrice,
                        'total_price' => $lineTotal,
                        'product_snapshot' => json_encode([
                            'name' => $product->name ?? "Product #{$productId}",
                            'image' => $product->image ?? null,
                            'unit' => $product->unit ?? null,
                            'slug' => $product->slug ?? null,
                        ]),
                    ];
                }
                $subtotal = round($subtotal, 2);
                $deliveryFee = 50;
                $total = $subtotal + $deliveryFee;

                $storeRiders = $ridersByStore->get($storeId, collect());
                $riderId = in_array($status, ['out_for_delivery', 'delivered'], true) && $storeRiders->isNotEmpty()
                    ? $storeRiders->random()->id
                    : null;

                $customerConfirmedAt = $status === 'delivered'
                    ? $createdAt->copy()->addMinutes(rand(20, 60))
                    : null;

                // Insert per order and use the REAL id for its items — a
                // positional counter only matches on a pristine database
                // (MySQL never resets auto-increment after rollbacks).
                $orderId = (int) DB::table('orders')->insertGetId([
                    'order_number' => 'ORD-'.str_pad($orderSeq + 1, 6, '0', STR_PAD_LEFT),
                    'customer_id' => $customerId,
                    'rider_id' => $riderId,
                    'store_id' => $storeId,
                    'status' => $status,
                    'payment_status' => $paymentStatus,
                    'delivery_address' => $address,
                    'delivery_latitude' => -30.5472 + (mt_rand(-50, 50) / 1000),
                    'delivery_longitude' => 29.4244 + (mt_rand(-50, 50) / 1000),
                    'subtotal' => $subtotal,
                    'delivery_fee' => $deliveryFee,
                    'total' => $total,
                    'customer_confirmed_at' => $customerConfirmedAt,
                    'created_at' => $createdAt,
                    // A delivered order's last update IS its delivery, which
                    // is what the "delivered today" metric counts.
                    'updated_at' => $customerConfirmedAt ?? $createdAt,
                ]);

                $orderSeq++;

                foreach ($itemDrafts as $draft) {
                    $orderItems[] = [
                        ...$draft,
                        'order_id' => $orderId,
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ];
                }

            }
        }

        if ($orderItems !== []) {
            foreach (array_chunk($orderItems, 500) as $chunk) {
                DB::table('order_items')->insert($chunk);
            }
        }

        $this->command?->info("Created {$orderSeq} orders with ".count($orderItems).' items.');
    }

    private function createCustomers(int $count): void
    {
        $this->command?->info("Creating {$count} test customers...");
        for ($i = 0; $i < $count; $i++) {
            DB::table('users')->insert([
                'name' => "Customer {$i}",
                'email' => "customer{$i}@test.example.com",
                'password' => bcrypt('password'),
                'role' => 'customer',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    private function weightedHour(): int
    {
        $weights = [
            0, 0, 0, 0, 0, 0, 0, 0, 1, 2,
            3, 6, 8, 7, 4, 3, 5, 7, 6, 4,
            3, 2, 1, 0,
        ];

        return $this->weightedRandom(array_keys($weights), $weights);
    }

    private function weightedRandom(array $values, array $weights): mixed
    {
        $total = array_sum($weights);
        $rand = mt_rand(1, $total);
        $cumulative = 0;
        foreach ($values as $i => $value) {
            $cumulative += $weights[$i];
            if ($rand <= $cumulative) {
                return $value;
            }
        }

        return end($values);
    }

    private function gaussianRandom(float $mean, float $stdDev, float $min, float $max): float
    {
        $u1 = mt_rand() / mt_getrandmax();
        $u2 = mt_rand() / mt_getrandmax();
        $z = sqrt(-2 * log($u1)) * cos(2 * M_PI * $u2);

        return max($min, min($max, $mean + $z * $stdDev));
    }
}
