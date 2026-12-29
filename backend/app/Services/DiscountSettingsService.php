<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class DiscountSettingsService
{
    public const DEFAULT_MAX_PERCENT = 70;

    public function maxDiscountPercent(): int
    {
        $value = DB::table('settings')
            ->where('key', 'max_discount_percent')
            ->value('value');

        if ($value === null) {
            return self::DEFAULT_MAX_PERCENT;
        }

        return max(1, min(100, (int) $value));
    }

    public function setMaxDiscountPercent(int $percent): int
    {
        $percent = max(1, min(100, $percent));
        $now = now();

        DB::table('settings')->updateOrInsert(
            ['key' => 'max_discount_percent'],
            ['value' => (string) $percent, 'created_at' => $now, 'updated_at' => $now],
        );

        return $percent;
    }

    public function minimumPrice(float $basePrice): float
    {
        return round($basePrice * (1 - $this->maxDiscountPercent() / 100), 2);
    }

    public function withinCap(float $basePrice, float $candidatePrice): bool
    {
        return $candidatePrice + 0.001 >= $this->minimumPrice($basePrice);
    }

    public function discountPercent(float $basePrice, float $finalPrice): int
    {
        if ($basePrice <= 0 || $finalPrice >= $basePrice) {
            return 0;
        }

        return (int) round((($basePrice - $finalPrice) / $basePrice) * 100);
    }
}
