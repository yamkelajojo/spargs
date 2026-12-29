<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\BannerCreative;
use App\Models\Product;
use App\Models\Special;
use App\Services\PricingService;
use App\Services\StoreContext;
use App\Services\MediaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;

class BannerController extends Controller
{
    /** The 27 banner-engine templates the admin can choose from. */
    private const DESIGN_TEMPLATES = [
        'obsidian-studio', 'sunlit-market', 'kinetic-blast', 'frame-break-portal', 'prism-pavilion',
        'runway-monolith', 'isometric-arcade',
        'atelier-velvet', 'broadsheet', 'fresh-market-classic', 'pop-promo', 'cinema', 'burst-crate',
        'runway-spotlight', 'petrol-grid',
        'neon-pulse', 'paper-pop', 'aurora-glass', 'brutal-grid', 'sunset-market', 'midnight-orbit',
        'signature-atelier', 'signature-market', 'signature-megaphone', 'signature-orbit',
        'signature-breakout', 'signature-runway',
    ];

    public function __construct(
        private StoreContext $storeContext,
        private PricingService $pricingService,
        private MediaService $media,
    ) {}

    /**
     * GET /api/banners
     * Public: return active published banners, each with a `special` summary
     * (id/slug/title) when the banner fronts a sale - clients deep-link to
     * the sale's products instead of a free-text URL.
     */
    public function index(Request $request): JsonResponse
    {
        $storeId = $request->filled('store_id') ? (int) $request->query('store_id') : null;

        $banners = BannerCreative::published()
            ->with(['store:id,name,slug', 'special:id,slug,title,store_id'])
            // A shopper in a store sees chain-wide banners plus that store's
            // own; without a store context (generic marketing pages) the full
            // published feed is returned.
            ->when($storeId !== null, fn ($query) => $query->where(
                fn ($q) => $q->whereNull('store_id')->orWhere('store_id', $storeId),
            ))
            ->orderBy('created_at', 'desc')
            ->get();

        $this->enrichDesigns($banners, $storeId);

        return response()->json(['data' => $banners]);
    }

    /**
     * GET /api/admin/banners
     * Admin: list banners scoped to the user's store.
     */
    public function adminIndex(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = BannerCreative::with(['store:id,name,slug', 'special:id,slug,title,store_id']);

        if ($user->role->value === 'developer') {
            // Developers see all banners
        } else {
            $store = $this->storeContext->resolve($user);
            $query->where('store_id', $store->id);
        }

        $banners = $query->orderBy('created_at', 'desc')->get();
        $this->enrichDesigns($banners);

        return response()->json(['data' => $banners]);
    }

    /**
     * POST /api/admin/banners
     * Create a new banner - either a legacy slide banner or a new-format
     * designed banner, standalone or linked to a sale (`special_id`).
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules(create: true));

        $user = $request->user();

        // Enforce store scoping for non-developers
        if ($user->role->value !== 'developer') {
            $store = $this->storeContext->resolve($user);
            $validated['store_id'] = $store->id;
        }

        if (isset($validated['special_id']) && $validated['special_id'] !== null) {
            $special = Special::findOrFail($validated['special_id']);
            $this->authorizeSpecial($user, $special);

            if (isset($validated['slides']) && is_array($validated['slides']) && $validated['slides'] !== []) {
                $validated['slides'] = $this->withSaleCta($validated['slides'], $validated['special_id']);
            }
            if (isset($validated['design']) && is_array($validated['design'])) {
                $validated['design'] = $this->applySaleToDesign($validated['design'], $special);
            }
        }

        // New-format banners have no slides; store an empty list so the
        // legacy renderer (and the non-null column) stay happy.
        if (! empty($validated['design']) && ! array_key_exists('slides', $validated)) {
            $validated['slides'] = [];
        }

        $validated['created_by'] = $user->id;
        $validated['status'] = $validated['status'] ?? 'draft';

        $banner = BannerCreative::create($validated);
        $banner->load('store:id,name,slug', 'special:id,slug,title,store_id');
        $this->enrichDesigns(collect([$banner]));

        return response()->json(['data' => $banner], 201);
    }

    /**
     * GET /api/admin/banners/{id}
     * Show a single banner.
     */
    public function show(Request $request, BannerCreative $banner): JsonResponse
    {
        $this->authorizeBanner($request, $banner);

        $banner->load('store:id,name,slug', 'creator:id,name', 'special:id,slug,title,store_id');
        $this->enrichDesigns(collect([$banner]));

        return response()->json(['data' => $banner]);
    }

    /**
     * PUT /api/admin/banners/{id}
     * Update a banner.
     */
    public function update(Request $request, BannerCreative $banner): JsonResponse
    {
        $this->authorizeBanner($request, $banner);

        $validated = $request->validate($this->rules(create: false));

        // Same tenant guard as store(): a non-developer can never move a
        // banner into another store's rotation by passing store_id.
        $user = $request->user();
        if ($user->role->value !== 'developer') {
            $validated['store_id'] = $this->storeContext->resolve($user)->id;
        }

        if (array_key_exists('special_id', $validated) && $validated['special_id'] !== null) {
            $special = Special::findOrFail($validated['special_id']);
            $this->authorizeSpecial($user, $special);

            if (array_key_exists('slides', $validated) && is_array($validated['slides'])) {
                $validated['slides'] = $this->withSaleCta($validated['slides'], $validated['special_id']);
            }
            if (array_key_exists('design', $validated) && is_array($validated['design'])) {
                $validated['design'] = $this->applySaleToDesign($validated['design'], $special);
            }
        }

        // A design-format update always wins over any stale slides.
        if (array_key_exists('design', $validated) && is_array($validated['design'])) {
            $validated['slides'] = [];
        } elseif (array_key_exists('slides', $validated)) {
            // A legacy slide update clears any previous design.
            $validated['design'] = null;
        }

        $banner->update($validated);
        $banner->refresh()->load('store:id,name,slug', 'special:id,slug,title,store_id');
        $this->enrichDesigns(collect([$banner]));

        return response()->json(['data' => $banner]);
    }

    /**
     * DELETE /api/admin/banners/{id}
     * Delete a banner.
     */
    public function destroy(Request $request, BannerCreative $banner): JsonResponse
    {
        $this->authorizeBanner($request, $banner);

        $banner->delete();

        return response()->json(['message' => 'Banner deleted']);
    }

    /**
     * POST /api/banners/{banner}/event
     * Public, anonymous counter for banner impressions and CTA clicks.
     */
    public function trackEvent(Request $request, BannerCreative $banner): JsonResponse
    {
        $validated = $request->validate([
            'type' => ['required', Rule::in(['view', 'click'])],
        ]);

        if ($banner->status !== 'published') {
            abort(404);
        }

        $column = $validated['type'] === 'view' ? 'views' : 'clicks';
        $banner->increment($column);

        return response()->json([
            'data' => [
                'id' => $banner->id,
                'views' => (int) $banner->views,
                'clicks' => (int) $banner->clicks,
            ],
        ]);
    }

    // ------------------------------------------------------------------
    // Internals
    // ------------------------------------------------------------------

    /** Shared validation rules for create/update. */
    private function rules(bool $create): array
    {
        return [
            'name' => $create ? 'required|string|max:255' : 'sometimes|string|max:255',
            'store_id' => 'nullable|exists:stores,id',
            'special_id' => 'nullable|exists:specials,id',
            'slides' => $create
                ? ['nullable', 'array', 'min:1', 'required_without:design']
                : ['sometimes', 'array', 'min:1'],
            'slides.*.subtitle' => 'nullable|string',
            'slides.*.title' => 'required|string',
            'slides.*.ctaLabel' => 'nullable|string',
            'slides.*.event' => 'nullable|string',
            'slides.*.url' => 'nullable|string',
            'slides.*.image' => 'nullable|string|max:255',
            'slides.*.bgType' => 'required|in:solid,gradient,radial',
            'slides.*.colors' => 'required|array|min:1',
            'slides.*.colors.*' => 'string',
            'slides.*.pattern' => 'nullable|string',

            'design' => $create
                ? ['nullable', 'array', 'required_without:slides']
                : ['sometimes', 'array'],
            'design.version' => 'nullable|integer',
            'design.template' => ['required_with:design', 'string', Rule::in(self::DESIGN_TEMPLATES)],
            'design.theme' => 'nullable|string|max:40',
            'design.eyebrow' => 'nullable|string|max:80',
            'design.title' => 'required_with:design|string|max:120',
            'design.subtitle' => 'nullable|string|max:240',
            'design.badge' => 'nullable|array',
            'design.badge.value' => 'nullable|string|max:40',
            'design.badge.label' => 'nullable|string|max:40',
            'design.badgeMode' => 'nullable|in:auto,custom',
            'design.dates' => 'nullable|array',
            'design.dates.start' => 'nullable|date',
            'design.dates.end' => 'nullable|date',
            'design.cta' => 'required_with:design|array',
            'design.cta.label' => 'required_with:design|string|max:40',
            'design.cta.href' => 'required_with:design|string|max:255',
            'design.productIds' => 'required_with:design|array|min:1|max:7',
            'design.productIds.*' => 'integer|distinct|exists:products,id',
            'design.layout' => 'nullable|in:arc,gallery,lineup',
            'design.accent' => ['nullable', 'string', 'regex:/^#[0-9a-fA-F]{3,8}$/'],
            'design.showPrices' => 'nullable|boolean',

            'status' => 'nullable|in:draft,published',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
        ];
    }

    private function authorizeBanner(Request $request, BannerCreative $banner): void
    {
        $user = $request->user();

        if ($user->role->value === 'developer') {
            return;
        }

        $store = $this->storeContext->resolve($user);

        if ($banner->store_id !== $store->id) {
            abort(403, 'Unauthorized to access this banner');
        }
    }

    /**
     * A store operator may only link their own store's sale (or a
     * chain-wide sale). Developers may link any.
     */
    private function authorizeSpecial($user, Special $special): void
    {
        if ($user->role->value === UserRole::Developer->value) {
            return;
        }

        if ($special->store_id !== null && (int) $special->store_id !== (int) $this->storeContext->resolve($user)->id) {
            abort(403, 'Unauthorized to link this sale');
        }
    }

    /** Force each slide's CTA to the linked sale's public path. */
    private function withSaleCta(array $slides, int $specialId): array
    {
        $special = Special::findOrFail($specialId);

        foreach ($slides as $i => $slide) {
            $slides[$i]['url'] = '/specials/'.$special->slug;
        }

        return $slides;
    }

    /**
     * A sale-linked designed banner follows the live sale: the product list
     * (up to the seven the stage can hold), the printed dates and the CTA
     * destination are owned by the sale, never by stale banner copy.
     */
    private function applySaleToDesign(array $design, Special $special): array
    {
        $saleProductIds = $special->products()
            ->pluck('products.id')
            ->map(fn ($id) => (int) $id)
            ->take(7)
            ->all();

        if ($saleProductIds !== []) {
            $design['productIds'] = $saleProductIds;
        }

        $design['dates'] = [
            'start' => $special->start_date?->toDateString(),
            'end' => $special->end_date?->toDateString(),
        ];
        $design['cta'] = is_array($design['cta'] ?? null) ? $design['cta'] : [];
        $design['cta']['href'] = '/specials/'.$special->slug;

        return $design;
    }

    /**
     * Attach live product data (price, original price, name, slug, category)
     * to every new-format banner so clients never render a stale price or
     * product name. Legacy slide banners pass through untouched.
     */
    private function enrichDesigns(Collection $banners, ?int $storeId = null): void
    {
        $productIds = [];

        foreach ($banners as $banner) {
            if (! is_array($banner->design)) {
                continue;
            }
            foreach (($banner->design['productIds'] ?? []) as $id) {
                $productIds[(int) $id] = true;
            }
        }

        $products = collect();
        if ($productIds !== []) {
            $products = Product::whereIn('id', array_keys($productIds))
                ->where('is_active', true)
                ->with(['category', 'specials'])
                ->get()
                ->keyBy('id');
        }

        foreach ($banners as $banner) {
            if (! is_array($banner->design)) {
                continue;
            }

            $design = $banner->design;
            $special = $banner->relationLoaded('special') ? $banner->special : null;
            $pricingStoreId = $storeId ?? $special?->store_id ?? $banner->store_id;
            $resolved = [];

            foreach (($design['productIds'] ?? []) as $id) {
                $product = $products->get((int) $id);
                if (! $product) {
                    continue;
                }

                $price = $this->pricingService->resolve(
                    $product,
                    $product->specials ?? collect(),
                    $pricingStoreId,
                );
                $effective = $price['effective_price'];

                $resolved[] = [
                    'id' => $product->id,
                    'name' => $product->name,
                    'slug' => $product->slug,
                    'price' => $effective,
                    'was' => $price['saving'] > 0 ? $price['original_price'] : null,
                    'discount_percent' => $price['discount_percent'],
                    'sale_name' => $price['sale_name'],
                    'winning_source' => $price['winning_source'],
                    'unit' => $product->unit,
                    'department' => $product->department,
                    'ageRestricted' => (bool) $product->age_restricted,
                    'category' => $product->category?->slug,
                    'cutout_image' => $product->cutout_image ? $this->media->url($product->cutout_image, null) : null,
                    'cutout_metadata' => $product->cutout_metadata,
                ];
            }

            $design['products'] = $resolved;
            $banner->setAttribute('design', $design);
        }
    }
}
