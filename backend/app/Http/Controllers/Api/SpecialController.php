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
            ->with(['store:id,name,slug', 'banner:id,name,status'])
            ->orderBy('sort_order');

        // Sales are chain-wide regardless of the creating store.

        $specials = $query->get();

        // Hide / pause offers that have no sellable products left. Keep their
        // setup so they reappear when eligible products returned. A store
        // context scopes the check to that store; without it, chain-wide
        // sales check any store.
        foreach ($specials as $special) {
            $context = $storeId;
            $special->load(['products' => $this->productQuery($context)]);
            $this->enrich($special, $context);
        }

        $specials = $specials->filter(fn ($special) => $special->products->isNotEmpty())->values();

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
            ->with(['store:id,name,slug', 'banner:id,name,status'])
            ->firstOrFail();

        // The selected store filters stock, never the sale itself.
        $pricingStoreId = $storeId;

        $special->load(['products' => $this->productQuery($pricingStoreId)]);

        $this->enrich($special, $pricingStoreId);

        return $this->saleResponse($special);
    }

    private function saleResponse(Special $special): JsonResponse
    {
        $payload = $special->toArray();
        $payload['in_window'] = $special->is_active
            && $special->start_date->lessThanOrEqualTo(now())
            && $special->end_date->greaterThanOrEqualTo(now());

        return response()->json(['data' => $payload]);
    }

    private function productQuery(?int $storeId = null): \Closure
    {
        return function ($query) use ($storeId): void {
            // Load products with everything the catalogue clients need:
            // store availability (add-to-cart), category (filtering) and
            // the specials relation (deal-price cascade inputs).
            $query->availableProducts($storeId)
                ->with(['category', 'specials', 'storeProducts.store:id,name,slug,is_active']);
        };
    }

    private function enrich(Special $special, ?int $storeId = null): void
    {
        $pricingStoreId = $storeId;

        foreach ($special->products as $product) {
            // Price the chain-wide sale and shape stock for the selected store.
            $this->pricingService->applyToProduct($product, $pricingStoreId, $product->specials ?? collect());

            $this->media->applyToProduct($product);
            app(\App\Services\ProductVariantService::class)->appendVariantSiblings($product, $pricingStoreId);

            // Same `stores` shape the catalogue emits (mobile's mapper and
            // add-to-cart read it): only in-stock, available rows.
            $storeProducts = $product->storeProducts
                ->where('is_available', true)
                ->filter(fn ($row) => $row->store?->is_active);
            if ($pricingStoreId !== null) {
                $storeProducts = $storeProducts->where('store_id', $pricingStoreId);
            }
            $storeProducts = $storeProducts->values();

            $product->store_count = $storeProducts->count();
            $product->stores = $storeProducts->map(fn ($sp) => [
                'store_product_id' => $sp->id,
                'id' => $sp->store->id,
                'name' => $sp->store->name,
                'slug' => $sp->store->slug,
                'is_available' => $sp->is_available,
            ])->values();
        }
    }

}
