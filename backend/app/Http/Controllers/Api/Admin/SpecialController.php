<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\BannerCreative;
use App\Models\Product;
use App\Models\Special;
use App\Services\DiscountSettingsService;
use App\Services\PricingService;
use App\Services\StoreContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

/**
 * Sale (Special) management for store operators.
 *
 * Roles: developer (any store, or chain-wide), store_owner / store_manager
 * (own store only, enforced via StoreContext). A sale is created together
 * with its products and optional per-product special prices, and a banner
 * can be linked to front it on the home page.
 */
class SpecialController extends Controller
{
    public function __construct(
        private StoreContext $storeContext,
        private PricingService $pricing,
        private DiscountSettingsService $discountSettings,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        // No product column constraint: a constrained eager load drops the
        // product_special pivot (special_price), which the admin product
        // picker needs to prefill existing sale prices.
        $query = Special::with(['products', 'store:id,name,slug', 'banner']);

        if ($user->role->value !== UserRole::Developer->value) {
            $query->where('store_id', $this->storeContext->resolve($user)->id);
        }

        $perPage = $request->has('per_page') ? max(1, min((int) $request->query('per_page'), 100)) : 50;
        $paginator = $query->orderByDesc('created_at')->paginate($perPage);

        foreach ($paginator->items() as $item) {
            $this->liftPivotPrices($item);
            $this->attachDiscountCounts($item);
        }

        if ($request->has('per_page') || $request->has('page')) {
            return response()->json($paginator);
        }

        return response()->json(['data' => $paginator->items(), 'meta' => [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'total_wins' => array_sum(array_map(fn ($item) => (int) $item->wins_count, $paginator->items())),
            'total_overridden' => array_sum(array_map(fn ($item) => (int) $item->overridden_count, $paginator->items())),
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            // The admin form does not ask for a slug: it is derived from the
            // title here. A client may still send one explicitly.
            'slug' => 'nullable|string|max:255|unique:specials,slug',
            'description' => 'nullable|string',
            'banner_image' => 'nullable|string|max:255',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after:start_date',
            'is_active' => 'boolean',
            'store_id' => 'nullable|exists:stores,id',
            'sort_order' => 'nullable|integer|min:0',
        ]);

        $validated['store_id'] = $this->resolveStoreId($request, $validated['store_id'] ?? null);
        $validated['is_active'] = $validated['is_active'] ?? true;
        $validated['slug'] = $this->uniqueSlug($validated['slug'] ?? $validated['title']);

        $special = Special::create($validated);
        $special->load(['products', 'store:id,name,slug']);
        $this->liftPivotPrices($special);
        $this->attachDiscountCounts($special);

        return response()->json(['data' => $special], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $special = $this->own($request, Special::findOrFail($id));
        $special->load(['products', 'store:id,name,slug', 'banner:id,name,status']);
        $availableIds = $special->availableProducts()->pluck('products.id');
        $special->setAttribute('unavailable_products', $special->products
            ->whereNotIn('id', $availableIds)
            ->map(fn ($product) => ['id' => $product->id, 'name' => $product->name])
            ->values());
        $this->liftPivotPrices($special);
        $this->attachDiscountCounts($special);

        return response()->json(['data' => $special]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $special = $this->own($request, Special::findOrFail($id));

        $validated = $request->validate([
            'title' => 'string|max:255',
            'slug' => 'string|max:255|unique:specials,slug,'.$id,
            'description' => 'nullable|string',
            'banner_image' => 'nullable|string|max:255',
            'start_date' => 'date',
            'end_date' => 'date|after:start_date',
            'is_active' => 'boolean',
            'sort_order' => 'nullable|integer|min:0',
        ]);

        // A store operator cannot move their sale to another store.
        unset($validated['store_id']);

        // The slug is a public URL: editing the title must not silently break
        // links (banners, shared sale pages). Only an explicit slug changes it.
        if (array_key_exists('slug', $validated)) {
            $requested = trim((string) $validated['slug']);
            if ($requested === '') {
                unset($validated['slug']);
            } else {
                $validated['slug'] = $this->uniqueSlug($requested, $special->id);
            }
        }

        $special->update($validated);
        $special->load(['products:id,name,slug,price,sale_price,unit', 'store:id,name,slug']);
        $this->liftPivotPrices($special);
        $this->attachDiscountCounts($special);
        $this->syncLinkedBanner($special);

        return response()->json(['data' => $special]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $special = $this->own($request, Special::findOrFail($id));
        $special->delete(); // pivot rows + linked banner cascade (nullOnDelete)

        return response()->json(['message' => 'Deleted']);
    }

    /**
     * DELETE /admin/specials/{id}/banner
     *
     * Remove (unlink) the banner from this sale. The banner record itself is
     * preserved so standalone branding keeps working; only the special_id link
     * is dropped. Requires confirmation on the client side.
     */
    public function removeBanner(Request $request, int $id): JsonResponse
    {
        $special = $this->own($request, Special::findOrFail($id));

        $banner = BannerCreative::where('special_id', $special->id)->first();
        if (! $banner) {
            return response()->json(['message' => 'No banner linked to this sale'], 404);
        }

        $banner->update(['special_id' => null]);

        return response()->json(['message' => 'Banner removed from sale', 'banner_id' => $banner->id]);
    }

    /**
     * PUT /admin/specials/{id}/products
     *
     * Idempotent full sync of a sale's products:
     *   { "products": [{ "product_id": 3, "special_price": 29.99 }, …] }
     *
     * - products in the payload are attached (or re-priced)
     * - products missing from the payload are detached
     * - `special_price` is optional; omitted = keep the previously stored
     *   pivot price, or none (the product's own price then applies)
     */
    public function syncProducts(Request $request, int $id): JsonResponse
    {
        $special = $this->own($request, Special::findOrFail($id));

        $validated = $request->validate([
            'products' => 'present|array',
            'products.*.product_id' => 'required|integer|exists:products,id',
            'products.*.special_price' => 'nullable|numeric|min:0',
        ]);

        // Products must be active and available in at least one SPARGS store.
        // Unavailable IDs are reported back to staff
        // instead of being silently dropped.
        $availableIds = Product::availableProducts()
            ->whereIn('id', array_column($validated['products'], 'product_id'))
            ->pluck('id')
            ->all();

        $requestedIds = array_column($validated['products'], 'product_id');
        // Keep previously attached products so their sale settings can be
        // restored when stock returns. New unavailable products are rejected.
        $attachedIds = $special->products()->pluck('products.id')->all();
        $unavailableIds = array_diff($requestedIds, $availableIds, $attachedIds);

        if ($unavailableIds !== []) {
            $unavailableNames = Product::whereIn('id', array_values($unavailableIds))
                ->pluck('name', 'id')
                ->all();
            $storeLabel = 'any active SPARGS store';

            $parts = [];
            foreach (array_values($unavailableIds) as $id) {
                $parts[] = ($unavailableNames[$id] ?? 'product #' . $id).' (#'.$id.')';
            }

            throw ValidationException::withMessages([
                'products' => 'The following products are not available in '.$storeLabel.' and cannot be added to this sale: '.implode(', ', $parts),
            ]);
        }

        // Previously stored pivot prices, keyed by product_id.
        $existing = $special->products()
            ->select('product_id', 'special_price')
            ->pluck('special_price', 'product_id');

        $attach = [];
        foreach ($validated['products'] as $entry) {
            $productId = (int) $entry['product_id'];

            if (isset($entry['special_price'])) {
                $attach[$productId] = ['special_price' => (float) $entry['special_price']];
            } elseif ($existing->has($productId) && $existing->get($productId) !== null) {
                $attach[$productId] = ['special_price' => (float) $existing->get($productId)];
            } else {
                $attach[$productId] = [];
            }
        }

        $this->failIfAnyPriceOverCap($attach);

        DB::transaction(function () use ($special, $attach): void {
            // Detach-all + re-attach: a repeated sync never leaves stale rows.
            $special->products()->detach();
            foreach ($attach as $productId => $pivot) {
                $special->products()->attach($productId, $pivot);
            }
        });

        $special->load('products');
        $this->liftPivotPrices($special);
        $this->attachDiscountCounts($special);
        $this->syncLinkedBanner($special);

        return response()->json(['data' => $special]);
    }

    // ------------------------------------------------------------------
    // Internals
    // ------------------------------------------------------------------

    /**
     * A URL-safe slug nobody else holds: the source text slugified, then
     * -2, -3… until free (ignoring the row being edited).
     */
    private function uniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'discount';
        $slug = $base;
        $suffix = 2;

        while (Special::where('slug', $slug)
            ->when($ignoreId !== null, fn ($query) => $query->whereKeyNot($ignoreId))
            ->exists()) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }

    /**
     * Keep a linked new-format banner's product list, dates, CTA and
     * automatic badge in step with the live sale. Legacy slide banners keep
     * their own slides untouched.
     */
    private function syncLinkedBanner(Special $special): void
    {
        $banner = BannerCreative::where('special_id', $special->id)->first();
        if (! $banner || ! is_array($banner->design) || $banner->design === []) {
            return;
        }

        $products = $special->products()->get();
        $design = $banner->design;

        if ($products->isNotEmpty()) {
            $saleIds = $products->pluck('id')->map(fn ($id) => (int) $id)->all();
            $existing = array_values(array_map('intval', $design['productIds'] ?? []));
            $keep = array_values(array_intersect($existing, $saleIds));
            $add = array_values(array_diff($saleIds, $keep));
            $design['productIds'] = array_slice(array_merge($keep, $add), 0, 7);
        }

        $design['dates'] = [
            'start' => $special->start_date?->toDateString(),
            'end' => $special->end_date?->toDateString(),
        ];
        $design['cta'] = is_array($design['cta'] ?? null) ? $design['cta'] : [];
        $design['cta']['href'] = '/specials/'.$special->slug;

        // Refresh the stored fallback badge; the live badge is still derived
        // from resolved product prices on every render.
        if (($design['badgeMode'] ?? 'auto') === 'auto') {
            $best = 0;
            $discounted = 0;
            foreach ($products as $product) {
                $base = (float) $product->price;
                if ($base <= 0) {
                    continue;
                }
                $candidates = [$base];
                if ($product->sale_price !== null) {
                    $candidates[] = (float) $product->sale_price;
                }
                if ($product->pivot?->special_price !== null) {
                    $candidates[] = (float) $product->pivot->special_price;
                }
                $final = min($candidates);
                $pct = (int) round((($base - $final) / $base) * 100);
                if ($pct >= 1) {
                    $discounted++;
                }
                $best = max($best, $pct);
            }
            if ($best >= 1) {
                $design['badge'] = ($products->count() === 1 && $discounted === 1)
                    ? ['value' => "{$best}% off"]
                    : ['value' => "Up to {$best}% off", 'label' => 'selected items'];
            }
        }

        $banner->design = $design;
        $banner->start_date = $special->start_date;
        $banner->end_date = $special->end_date;
        $banner->save();
    }

    private function failIfAnyPriceOverCap(array $attach): void
    {
        if ($attach === []) {
            return;
        }

        $products = Product::whereIn('id', array_keys($attach))
            ->get(['id', 'name', 'price'])
            ->keyBy('id');
        $percent = $this->discountSettings->maxDiscountPercent();

        foreach ($attach as $productId => $pivot) {
            if (! isset($pivot['special_price'])) {
                continue;
            }
            $product = $products->get($productId);
            if (! $product) {
                continue;
            }
            $base = (float) $product->price;
            $candidate = (float) $pivot['special_price'];
            if (! $this->discountSettings->withinCap($base, $candidate)) {
                $floor = $this->discountSettings->minimumPrice($base);
                throw ValidationException::withMessages([
                    'products' => "{$product->name} cannot be discounted more than {$percent}% - lowest allowed price is R ".number_format($floor, 2, '.', '').'.',
                ]);
            }
        }
    }

    /**
     * Report, per sale, how many attached products this sale actually wins
     * for the shopper versus how many are beaten by a cheaper rule (the
     * product's own sale_price or another active named sale).
     */
    private function attachDiscountCounts(Special $special): void
    {
        $productIds = $special->products->pluck('id')->all();
        $special->products_count = count($productIds);
        $special->wins_count = 0;
        $special->overridden_count = 0;

        if ($productIds === []) {
            return;
        }

        $now = now()->toDateTimeString();
        $rows = DB::table('product_special')
            ->join('specials', 'specials.id', '=', 'product_special.special_id')
            ->whereIn('product_special.product_id', $productIds)
            ->where('specials.is_active', true)
            ->where(function ($q) use ($now) {
                $q->whereNull('specials.start_date')->orWhere('specials.start_date', '<=', $now);
            })
            ->where(function ($q) use ($now) {
                $q->whereNull('specials.end_date')->orWhere('specials.end_date', '>=', $now);
            })
            ->select('product_special.product_id', 'specials.*', 'product_special.special_price as pivot_special_price')
            ->get()
            ->groupBy('product_id');

        foreach ($special->products as $product) {
            $candidates = ($rows->get($product->id) ?? collect())->map(function ($row) {
                $model = new Special;
                $model->forceFill((array) $row);
                $model->setRelation('pivot', (object) ['special_price' => $row->pivot_special_price]);

                return $model;
            });

            $resolved = $this->pricing->resolve($product, $candidates);
            if ($resolved['discount_percent'] <= 0) {
                continue;
            }
            if ($resolved['winning_source'] === 'special'
                && (int) $resolved['winning_special_id'] === (int) $special->id) {
                $special->wins_count++;
            } else {
                $special->overridden_count++;
            }
        }
    }

    /**
     * product_special.special_price only rides along as $product->pivot->…,
     * but the admin editor's prefill (and the Product type) read it as a
     * top-level product field — same shape the public controller uses for
     * effective_price. Copy it up so the sale editor can show existing prices.
     */
    private function liftPivotPrices(Special $special): void
    {
        foreach ($special->products as $product) {
            $product->setAttribute('special_price', $product->pivot->special_price ?? null);
        }
    }

    /**
     * store_id handling: developers may omit it (chain-wide) or target any
     * store; everyone else is locked to their own store and can never
     * write another store's id.
     */
    private function resolveStoreId(Request $request, ?int $store_id): ?int
    {
        $user = $request->user();

        if ($user->role->value === UserRole::Developer->value) {
            return $store_id; // null = chain-wide
        }

        return $this->storeContext->resolve($user)->id;
    }

    /** 403 unless the user may act on this sale. Returns the sale. */
    private function own(Request $request, Special $special): Special
    {
        $user = $request->user();

        if ($user->role->value !== UserRole::Developer->value) {
            $store = $this->storeContext->resolve($user);
            if ((int) $special->store_id !== (int) $store->id) {
                abort(403, 'Unauthorized to access this sale');
            }
        }

        return $special;
    }
}
