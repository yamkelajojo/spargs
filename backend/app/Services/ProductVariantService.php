<?php

namespace App\Services;

use App\Models\Product;
use App\Models\StoreProduct;

class ProductVariantService
{
    public function __construct(private MediaService $media, private PricingService $pricingService) {}

    public function appendVariantSiblings(Product $product, ?int $storeId = null): void
    {
        if ($product->variant_group === null) {
            return;
        }

        $siblings = Product::where('variant_group', $product->variant_group)
            ->where('is_active', true)
            ->with([
                'specials',
                'storeProducts' => fn ($q) => $q
                    ->where('is_available', true)
                    ->whereHas('store', fn ($store) => $store->where('is_active', true))
                    ->with('store:id,name,slug,is_active'),
            ])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $product->variants = $siblings->map(function (Product $sibling) use ($storeId) {
            $this->media->applyToProduct($sibling);

            $availableStores = $sibling->storeProducts
                ->filter(fn (StoreProduct $sp) => $sp->store !== null && $sp->store->is_active)
                ->when($storeId !== null, fn ($stores) => $stores->where('store_id', $storeId))
                ->values();

            return [
                'id' => $sibling->id,
                'name' => $sibling->name,
                'slug' => $sibling->slug,
                'variant_label' => $sibling->variant_label,
                'unit' => $sibling->unit,
                'price' => $sibling->price,
                ...$this->pricingService->applyToProduct($sibling, $storeId, $sibling->specials ?? collect()),
                'image' => $sibling->image,
                'in_stock' => $availableStores->isNotEmpty(),
                // Same shape as the parent payload's `stores`, so the cart's
                // per-line pickup filter can trust each size's real shelf
                // stock instead of the style's aggregate.
                'stores' => $availableStores->map(fn (StoreProduct $sp) => [
                    'store_product_id' => $sp->id,
                    'id' => $sp->store->id,
                    'name' => $sp->store->name,
                    'slug' => $sp->store->slug,
                    'is_available' => $sp->is_available,
                ])->values(),
            ];
        })->values();
    }

}
