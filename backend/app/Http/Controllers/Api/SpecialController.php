<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Special;
use App\Services\MediaService;
use App\Services\PricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SpecialController extends Controller
{
    public function __construct(
        private PricingService $pricingService,
        private MediaService $media,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $storeId = $request->filled('store_id') ? (int) $request->query('store_id') : null;

        $query = Special::activeWindow()
            ->with(['products' => $this->productQuery(), 'store:id,name,slug', 'banner:id,name,status'])
            ->orderBy('sort_order');

        // A store's sale belongs to that store; chain-wide sales (store_id
        // null) are always listed. No store context keeps the full list.
        if ($storeId !== null) {
            $query->where(fn ($q) => $q->whereNull('store_id')->orWhere('store_id', $storeId));
        }

        $specials = $query->get();

        foreach ($specials as $special) {
            $this->enrich($special, $storeId);
        }

        return response()->json(['data' => $specials]);
    }

    /**
     * GET /api/specials/{slug}
     *
     * Single sale landing: the sale with its products, whether or not the
     * date window has passed (clients show an "Ended" badge).
     */
    public function show(Request $request, string $slug): JsonResponse
    {
        $storeId = $request->filled('store_id') ? (int) $request->query('store_id') : null;

        $special = Special::where('slug', $slug)
            ->with(['products' => $this->productQuery(), 'store:id,name,slug', 'banner:id,name,status'])
            ->firstOrFail();

        $this->enrich($special, $storeId);

        $payload = $special->toArray();
        $payload['in_window'] = $special->is_active
            && $special->start_date->lessThanOrEqualTo(now())
            && $special->end_date->greaterThanOrEqualTo(now());

        return response()->json(['data' => $payload]);
    }

    private function productQuery(): \Closure
    {
        return function ($query): void {
            // Load products with everything the catalogue clients need:
            // store availability (add-to-cart), category (filtering) and
            // the specials relation (deal-price cascade inputs).
            $query->where('is_active', true)
                ->with(['category', 'specials', 'storeProducts.store:id,name,slug']);
        };
    }

    private function enrich(Special $special, ?int $storeId = null): void
    {
        // A sale's products are priced in the sale's own store context; an
        // explicit shopper store still wins. Without this a store sale's
        // landing page would hide its own deal under the default scoping.
        $pricingStoreId = $storeId ?? $special->store_id;

        foreach ($special->products as $product) {
            $product->effective_price = $this->pricingService->effectivePrice($product, $product->specials ?? collect(), $pricingStoreId);

            $this->media->applyToProduct($product);

            // Same `stores` shape the catalogue emits (mobile's mapper and
            // add-to-cart read it): only in-stock, available rows.
            $storeProducts = $product->storeProducts
                ->where('is_available', true)
                ->where('stock_quantity', '>', 0)
                ->values();

            $product->store_count = $storeProducts->count();
            $product->stores = $storeProducts->map(fn ($sp) => [
                'store_product_id' => $sp->id,
                'id' => $sp->store->id,
                'name' => $sp->store->name,
                'slug' => $sp->store->slug,
                'stock_quantity' => $sp->stock_quantity,
                'available_quantity' => max(0, $sp->stock_quantity - ($sp->reserved_quantity ?? 0)),
                'is_available' => $sp->is_available,
            ])->values();
        }
    }

}
