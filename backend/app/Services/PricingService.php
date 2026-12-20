<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Collection;

class PricingService
{
    /**
     * One pricing rule: the shopper pays the lowest applicable price among
     * the base price, the product's own sale price, and any active special.
     * Two discount mechanisms must never compete — a product-level sale
     * cannot shadow a cheaper collection special.
     *
     * Store scoping is the default: a special owned by a store only applies
     * when that store is the context. Without a store context only chain-wide
     * specials (store_id null) apply, because a store's deal is not a price
     * anyone can claim elsewhere.
     *
     * @param  int|null  $storeId  The store the shopper is buying from.
     */
    public function effectivePrice(Product $product, ?Collection $specials = null, ?int $storeId = null): float
    {
        $prices = [(float) $product->price];

        if ($product->sale_price !== null) {
            $prices[] = (float) $product->sale_price;
        }

        if ($specials !== null && $specials->isNotEmpty()) {
            $now = now();

            foreach ($specials as $special) {
                $specialStoreId = $special->store_id ?? null;
                if ($specialStoreId !== null && (int) $specialStoreId !== $storeId) {
                    continue;
                }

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

                if ($price !== null) {
                    $prices[] = (float) $price;
                }
            }
        }

        return min($prices);
    }
}
