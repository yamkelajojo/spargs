<?php

namespace App\Services;

use App\Models\Product;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class PricingService
{
    public function __construct(private ?DiscountSettingsService $discountSettings = null)
    {
    }

    /**
     * One pricing rule: the shopper pays the lowest applicable price among
     * the base price, the product's own sale price, and any active special.
     * Two discount mechanisms must never compete — a product-level sale
     * cannot shadow a cheaper collection special.
     *
     * Sales apply across all SPARGS stores. A special's store_id records
     * administrative ownership and never limits the sale price.
     *
     * @param  int|null  $storeId  Fulfilment store context.
     */
    public function effectivePrice(Product $product, ?Collection $specials = null, ?int $storeId = null): float
    {
        return $this->resolve($product, $specials, $storeId)['effective_price'];
    }

    /**
     * Resolve the winning discount rule for a product, including why it won.
     * Cheapest final price wins; ties go to a named sale over a product-level
     * sale_price, then to the earliest sort_order / id for determinism.
     *
     * @return array<string, mixed>
     */
    public function resolve(Product $product, ?Collection $specials = null, ?int $storeId = null): array
    {
        $settings = $this->discountSettings();
        $base = round((float) $product->price, 2);
        $floor = $settings->minimumPrice($base);

        $candidates = [[
            'price' => $base,
            'source' => 'regular',
            'sale_name' => null,
            'special_id' => null,
            'sale_ends_at' => null,
            'priority' => 2,
            'sort_order' => 0,
            'id' => 0,
        ]];

        if ($product->sale_price !== null && (float) $product->sale_price < $base) {
            $candidates[] = [
                'price' => (float) $product->sale_price,
                'source' => 'sale_price',
                'sale_name' => null,
                'special_id' => null,
                'sale_ends_at' => null,
                'priority' => 1,
                'sort_order' => 0,
                'id' => 0,
            ];
        }

        if ($specials !== null && $specials->isNotEmpty()) {
            $now = now();

            foreach ($specials as $special) {
                // Only consider active specials within their date window.
                if (isset($special->is_active) && ! $special->is_active) {
                    continue;
                }
                if (isset($special->start_date) && $special->start_date && $now->lt($special->start_date)) {
                    continue;
                }
                if (isset($special->end_date) && $special->end_date && $now->gt($special->end_date)) {
                    continue;
                }

                $price = $special instanceof Product
                    ? $special->sale_price
                    : ($special->pivot->special_price ?? null);

                if ($price === null || (float) $price >= $base) {
                    continue;
                }

                $candidates[] = [
                    'price' => (float) $price,
                    'source' => 'special',
                    'sale_name' => $special->title ?? null,
                    'special_id' => $special->id ?? null,
                    'sale_ends_at' => isset($special->end_date) && $special->end_date
                        ? Carbon::parse($special->end_date)->toIso8601String()
                        : null,
                    'priority' => 0,
                    'sort_order' => (int) ($special->sort_order ?? 0),
                    'id' => (int) ($special->id ?? 0),
                ];
            }
        }

        usort($candidates, fn (array $a, array $b): int => [
            $a['price'], $a['priority'], $a['sort_order'], $a['id'],
        ] <=> [
            $b['price'], $b['priority'], $b['sort_order'], $b['id'],
        ]);

        $winner = $candidates[0];
        $final = round(max($floor, min($winner['price'], $base)), 2);
        $source = $final >= $base ? 'regular' : $winner['source'];
        $saleName = $source === 'regular' ? null : $winner['sale_name'];
        $specialId = $source === 'regular' ? null : $winner['special_id'];
        $endsAt = $source === 'regular' ? null : $winner['sale_ends_at'];

        return [
            'original_price' => $base,
            'final_price' => $final,
            'effective_price' => $final,
            'discount_percent' => $settings->discountPercent($base, $final),
            'saving' => round($base - $final, 2),
            'winning_source' => $source,
            'sale_name' => $saleName,
            'winning_special_id' => $specialId,
            'sale_ends_at' => $endsAt,
        ];
    }

    /**
     * Attach the full resolved price to a product so every endpoint shares
     * one consistent set of discount fields.
     *
     * @return array<string, mixed>
     */
    public function applyToProduct(Product $product, ?int $storeId = null, ?Collection $specials = null): array
    {
        $specials ??= $product->relationLoaded('specials')
            ? $product->specials
            : $product->specials()->get();

        $resolved = $this->resolve($product, $specials, $storeId);

        foreach ($resolved as $key => $value) {
            $product->setAttribute($key, $value);
        }

        // Offer metadata describes active chain-wide sales for this product.
        $offers = $specials->filter(function ($special) use ($storeId, $product) {
            if ($special instanceof Product || ! $special->is_active
                || ($special->start_date && now()->lt($special->start_date))
                || ($special->end_date && now()->gt($special->end_date))
                || $special->pivot?->special_price === null
                || (float) $special->pivot->special_price >= (float) $product->price) {
                return false;
            }

            $product->loadMissing('storeProducts.store');

            return $product->storeProducts->contains(fn ($stock) => $stock->is_available
                && $stock->store?->is_active
                && ($storeId === null || (int) $stock->store_id === $storeId));
        })->map(fn ($special) => [
            'id' => $special->id,
            'name' => $special->title,
            'store_id' => null,
            'discount_percent' => $this->resolve($product, collect([$special]), $storeId)['discount_percent'],
        ])->filter(fn ($offer) => $offer['discount_percent'] > 0)->values();
        $product->setAttribute('available_offers', $offers);

        return $resolved;
    }

    private function discountSettings(): DiscountSettingsService
    {
        return $this->discountSettings ?? app(DiscountSettingsService::class);
    }
}
