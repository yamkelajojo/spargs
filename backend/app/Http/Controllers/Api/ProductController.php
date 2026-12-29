<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StoreProduct;
use App\Services\MediaService;
use App\Services\PricingService;
use App\Services\ProductSearchService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    public function __construct(
        private PricingService $pricingService,
        private MediaService $media,
        private ProductSearchService $search,
    ) {}


    private function appendStoreAvailability(Product $product): void
    {
        // Uses the already-eager-loaded relation when available (one query
        // per page instead of one per product).
        if (! $product->relationLoaded('storeProducts')) {
            $product->load(['storeProducts' => fn ($q) => $q
                ->whereHas('store', fn ($store) => $store->where('is_active', true))
                ->where('is_available', true)
                ->where('stock_quantity', '>', 0)
                ->with('store:id,name,slug,is_active')]);
        }

        $storeProducts = $product->storeProducts
            ->filter(fn (StoreProduct $sp) => $sp->store !== null && $sp->store->is_active)
            ->where('is_available', true)
            ->where('stock_quantity', '>', 0)
            ->values();

        $product->store_count = $storeProducts->count();
        $product->stores = $storeProducts->map(fn (StoreProduct $sp) => [
            'store_product_id' => $sp->id,
            'id' => $sp->store->id,
            'name' => $sp->store->name,
            'slug' => $sp->store->slug,
            'stock_quantity' => $sp->stock_quantity,
            'available_quantity' => max(0, $sp->stock_quantity - ($sp->reserved_quantity ?? 0)),
            'is_available' => $sp->is_available,
        ])->values();
    }

    private function appendTrackingMetrics(array $products): void
    {
        $productIds = array_map(fn (Product $p) => $p->id, $products);
        if (empty($productIds)) {
            return;
        }

        $tracking = DB::table('user_tracking_events')
            ->where('event_type', 'product_view')
            ->whereIn('product_id', $productIds)
            ->select('product_id', DB::raw('COUNT(*) as view_count'))
            ->groupBy('product_id')
            ->get()
            ->keyBy('product_id');

        $cartEvents = DB::table('user_tracking_events')
            ->where('event_type', 'add_to_cart')
            ->whereIn('product_id', $productIds)
            ->select('product_id', DB::raw('COUNT(*) as cart_count'))
            ->groupBy('product_id')
            ->get()
            ->keyBy('product_id');

        foreach ($products as $product) {
            $views = $tracking->get($product->id)?->view_count ?? 0;
            $carts = $cartEvents->get($product->id)?->cart_count ?? 0;
            $product->view_count = (int) $views;
            $product->cart_count = (int) $carts;
            $product->conversion_rate = $views > 0 ? round($carts / $views * 100, 1) : 0.0;
        }
    }

    public function index(Request $request): JsonResponse
    {
        $query = Product::where('is_active', true)
            ->with([
                'category',
                'specials',
                'storeProducts' => fn ($q) => $q
                    ->whereHas('store', fn ($store) => $store->where('is_active', true))
                    ->with('store:id,name,slug,is_active'),
            ]);

        if ($request->filled('category')) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $request->category));
        }

        // Multi-category filtering (comma-separated slugs) so clients can
        // filter catalogue groups server-side instead of downloading the
        // whole catalogue and filtering in memory.
        if ($request->filled('categories')) {
            $slugs = collect(is_array($request->categories) ? $request->categories : explode(',', (string) $request->categories))
                ->map(fn ($slug) => trim((string) $slug))
                ->filter()
                ->unique()
                ->values();

            if ($slugs->isNotEmpty()) {
                $query->whereHas('category', fn ($q) => $q->whereIn('slug', $slugs->all()));
            }
        }

        if ($request->filled('featured')) {
            $query->where('is_featured', true);
        }

        // Department scoping: Nxiba (clothing) shares the catalogue tables but
        // must not leak into grocery-only surfaces (and vice versa).
        if ($request->filled('department')) {
            $query->where('department', (string) $request->query('department'));
        }

        if ($request->filled('search')) {
            // Ranked, multi-word matching across name, description, tags and
            // category (see ProductSearchService).
            $this->search->apply($query, (string) $request->query('search'));
        }

        if ($request->filled('tag')) {
            $tag = $request->tag;
            $escapedTag = addcslashes($tag, '%_\\');
            $query->where(function ($q) use ($tag, $escapedTag) {
                $q->where('tags', 'like', "%\"{$escapedTag}\"%");
                try {
                    $q->orWhereJsonContains('tags', $tag);
                } catch (\Throwable $e) {
                }
            });
        }

        $rawPerPage = $request->query('per_page', 20);
        $perPage = is_numeric($rawPerPage)
            ? max(1, min((int) $rawPerPage, 100))
            : 20;

        $storeId = $request->filled('store_id') ? (int) $request->query('store_id') : null;
        $onSpecial = filter_var($request->query('on_special'), FILTER_VALIDATE_BOOLEAN);
        $biggestDiscount = $request->query('sort') === 'biggest_discount';

        if ($onSpecial || $biggestDiscount) {
            $ranked = [];
            foreach ($query->get() as $index => $product) {
                $resolved = $this->pricingService->applyToProduct($product, $storeId, $product->specials ?? collect());
                if ($onSpecial && $resolved['discount_percent'] <= 0) {
                    continue;
                }
                $ranked[] = [
                    'product' => $product,
                    'index' => $index,
                    'percent' => $resolved['discount_percent'],
                    'saving' => $resolved['saving'],
                ];
            }

            if ($biggestDiscount) {
                usort($ranked, fn (array $a, array $b): int => [
                    $b['percent'], $b['saving'], $a['index'],
                ] <=> [
                    $a['percent'], $a['saving'], $b['index'],
                ]);
            }

            $currentPage = max(1, (int) $request->query('page', 1));
            $products = new LengthAwarePaginator(
                array_map(fn (array $entry) => $entry['product'], array_slice($ranked, ($currentPage - 1) * $perPage, $perPage)),
                count($ranked),
                $perPage,
                $currentPage,
                ['path' => $request->url(), 'query' => $request->query()],
            );
        } else {
            $products = $query->orderBy('sort_order')->paginate($perPage);
        }

        foreach ($products as $product) {
            $this->media->applyToProduct($product);
            if (! array_key_exists('effective_price', $product->getAttributes())) {
                $this->pricingService->applyToProduct($product, $storeId, $product->specials ?? collect());
            }
            $this->appendStoreAvailability($product);
        }

        $this->appendTrackingMetrics($products->items());

        return response()->json($products);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $storeId = $request->filled('store_id') ? (int) $request->query('store_id') : null;

        $product = Product::where('slug', $slug)
            ->where('is_active', true)
            ->with(['category', 'specials', 'storeProducts' => fn ($q) => $q
                ->where('is_available', true)
                ->where('stock_quantity', '>', 0)
                ->whereHas('store', fn ($store) => $store->where('is_active', true))
                ->with('store:id,name,slug,is_active')])
            ->firstOrFail();

        $this->media->applyToProduct($product);
        $this->pricingService->applyToProduct($product, $storeId, $product->specials ?? collect());
        $this->appendStoreAvailability($product);
        $this->appendTrackingMetrics([$product]);
        $this->appendVariantSiblings($product, $storeId);

        return response()->json(['data' => $product]);
    }

    /**
     * Nxiba size/colour variants are sibling Product rows sharing a
     * `variant_group`. The detail page needs them in one payload so the
     * picker can link between real SKUs (each with its own stock and price)
     * without a second round trip.
     */
    private function appendVariantSiblings(Product $product, ?int $storeId = null): void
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
                    ->where('stock_quantity', '>', 0)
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
                    'stock_quantity' => $sp->stock_quantity,
                    'available_quantity' => max(0, $sp->stock_quantity - ($sp->reserved_quantity ?? 0)),
                    'is_available' => $sp->is_available,
                ])->values(),
            ];
        })->values();
    }

    /**
     * Related / recommended items for the product page. Item-to-item scoring
     * (same aisle, bought together, price band, popularity) with a popularity
     * backfill so the shelf is always full. Same card shape as show().
     */
    public function related(string $slug, Request $request): JsonResponse
    {
        $product = Product::where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        $limit = min(12, max(1, (int) $request->query('limit', 8)));

        $service = new \App\Services\RecommendationService;
        $related = $service->getRelatedProducts($product, $limit);

        $storeId = $request->filled('store_id') ? (int) $request->query('store_id') : null;

        $related->each(function (Product $item) use ($storeId) {
            $this->media->applyToProduct($item);
            $this->pricingService->applyToProduct($item, $storeId, $item->specials ?? collect());
            $this->appendStoreAvailability($item);
        });

        $this->appendTrackingMetrics($related->all());

        return response()->json(['data' => $related->values()]);
    }
}
