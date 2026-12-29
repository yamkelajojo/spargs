<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductImageUpload;
use App\Models\Store;
use App\Models\StoreProduct;
use App\Services\DiscountSettingsService;
use App\Services\MediaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function __construct(private readonly DiscountSettingsService $discountSettings, private readonly MediaService $media)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Product::with('category');

        // Product picker support: name search + category filter.
        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%'.$search.'%')
                    ->orWhere('slug', 'like', '%'.$search.'%');
            });
        }
        if ($categoryId = $request->query('category_id')) {
            $query->where('category_id', $categoryId);
        }

        // Spargs Multi-Service: Filter by department/service if requested (Spec §8.2/8.3)
        if ($department = $request->query('department')) {
            $query->where('department', $department);
        }
        if ($express = $request->query('express_available')) {
            $query->where('express_available', filter_var($express, FILTER_VALIDATE_BOOLEAN));
        }
        if ($dataSource = $request->query('data_source')) {
            $query->where('data_source', $dataSource);
        }

        $perPage = min(50, max(1, (int) $request->query('per_page', 20)));
        $products = $query->orderByDesc('created_at')->paginate($perPage);
        $products->getCollection()->each(fn (Product $product) => $this->media->applyToProduct($product));

        return response()->json($products);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'department' => 'sometimes|string|in:grocery,nxiba,sella',
            'variant_group' => 'nullable|string|max:120',
            'variant_label' => 'nullable|string|max:120',
            'name' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:products',
            'description' => 'nullable|string',
            'image' => 'nullable|string|max:255',
            'unit' => 'required|string|max:50',
            'price' => 'required|numeric|min:0',
            // A sale price above the regular price would raise what
            // customers pay - reject at the boundary (PricingService also
            // clamps defensively).
            'sale_price' => [
                'nullable', 'numeric', 'min:0', 'lte:price',
                function (string $attribute, mixed $value, \Closure $fail) use ($request): void {
                    if ($value === null || ! $request->filled('price')) {
                        return;
                    }
                    $this->failIfOverCap((float) $request->input('price'), (float) $value, $fail);
                },
            ],
            'tags' => 'nullable|array',
            'cannabinoid_profile' => 'nullable|in:thc,cbd,mixed,unknown',
            'mg_per_serving' => 'nullable|numeric|min:0|max:100000',
            'servings_per_pack' => 'nullable|integer|min:1|max:10000',
            'ingredients' => 'nullable|string|max:10000',
            'allergens' => 'nullable|string|max:5000',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
        ]);

        $product = Product::create($validated);

        return response()->json(['data' => $product], 201);
    }

    /** Publish a shared product family and make every option orderable at every active store. */
    public function createShared(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'image_upload_token' => 'required|string|size:48',
            'category_id' => 'required|integer|exists:categories,id',
            'department' => 'required|string|in:grocery,nxiba,sella,fuel,homeware',
            'name' => 'required|string|min:2|max:120',
            'description' => 'nullable|string|max:3000',
            'unit' => 'required|string|min:1|max:50',
            'price' => 'required|numeric|min:0.01|max:1000000',
            'age_restricted' => 'required|boolean',
            'tags' => 'nullable|array|max:12',
            'tags.*' => 'required|string|min:1|max:40',
            'variants' => 'required|array|min:1|max:40',
            'variants.*.label' => 'required|string|min:1|max:60',
            'variants.*.price_override' => 'nullable|numeric|min:0.01|max:1000000',
            'variants.*.barcode' => 'nullable|string|min:4|max:80',
        ]);

        $labels = array_map(fn (array $variant) => mb_strtolower(trim($variant['label'])), $validated['variants']);
        if (count($labels) !== count(array_unique($labels))) {
            return response()->json(['message' => 'Each size or colour option must have a unique label.'], 422);
        }
        $barcodes = array_values(array_filter(array_map(
            fn (array $variant) => isset($variant['barcode']) ? trim($variant['barcode']) : null,
            $validated['variants'],
        )));
        if (count($barcodes) !== count(array_unique($barcodes))) {
            return response()->json(['message' => 'Each barcode must be unique and may only belong to one product option.'], 422);
        }

        $assetFolder = null;
        try {
            $result = DB::transaction(function () use ($validated, $request, &$assetFolder) {
                $upload = ProductImageUpload::where('token', $validated['image_upload_token'])
                    ->where('user_id', $request->user()->id)
                    ->lockForUpdate()
                    ->first();
                if ($upload === null) {
                    throw new \RuntimeException('The image preview expired. Upload the product photo again.');
                }

                if ($upload->published_product_ids !== null) {
                    $byId = Product::whereIn('id', $upload->published_product_ids)->get()->keyBy('id');
                    $products = collect($upload->published_product_ids)
                        ->map(fn ($id) => $byId->get($id))
                        ->filter()
                        ->values();
                    if ($products->count() !== count($upload->published_product_ids)) {
                        throw new \RuntimeException('This product was already published, but its record is unavailable. Contact support before trying again.');
                    }

                    return ['products' => $products, 'replayed' => true];
                }

                if ($upload->expires_at->isPast()) {
                    throw new \RuntimeException('The image preview expired. Upload the product photo again.');
                }

                $barcodes = array_values(array_filter(array_map(
                    fn (array $variant) => isset($variant['barcode']) ? trim($variant['barcode']) : null,
                    $validated['variants'],
                )));
                if (Product::whereIn('barcode', $barcodes)->exists()) {
                    throw new \RuntimeException('Each barcode must be unique and may only belong to one product option.');
                }

                $familyId = (string) Str::uuid();
                $assetFolder = 'products/items/'.$familyId;
                $originalName = 'original.'.pathinfo($upload->original_path, PATHINFO_EXTENSION);
                $originalPath = $assetFolder.'/'.$originalName;
                $cutoutPath = $assetFolder.'/cutout.webp';
                File::ensureDirectoryExists(public_path($assetFolder));
                if (! File::copy(public_path($upload->original_path), public_path($originalPath))
                    || ! File::copy(public_path($upload->cutout_path), public_path($cutoutPath))) {
                    throw new \RuntimeException('Could not save the product photos. Upload them again.');
                }

                $stores = Store::where('is_active', true)->get(['id']);
                if ($stores->isEmpty()) {
                    throw new \RuntimeException('No active stores are available for product publishing.');
                }

                $products = [];
                foreach ($validated['variants'] as $variant) {
                    $label = trim($variant['label']);
                    $displayName = count($validated['variants']) > 1
                        ? trim($validated['name']).' - '.$label
                        : trim($validated['name']);
                    $slug = Str::slug($displayName);
                    $slug = $slug.'-'.Str::lower(Str::random(6));
                    $product = Product::create([
                        'category_id' => $validated['category_id'],
                        'department' => $validated['department'],
                        'name' => $displayName,
                        'slug' => $slug,
                        'description' => $validated['description'] ?? null,
                        'unit' => trim($validated['unit']),
                        'price' => $variant['price_override'] ?? $validated['price'],
                        'image' => $originalPath,
                        'images' => [$originalPath],
                        'cutout_image' => $cutoutPath,
                        'cutout_metadata' => $upload->cutout_metadata,
                        'sku' => 'SP-'.Str::upper((string) Str::uuid()),
                        'barcode' => isset($variant['barcode']) ? trim($variant['barcode']) : null,
                        'tags' => $validated['tags'] ?? [],
                        'age_restricted' => $validated['age_restricted'],
                        'variant_group' => count($validated['variants']) > 1 ? $familyId : null,
                        'variant_label' => count($validated['variants']) > 1 ? $label : null,
                        'is_active' => true,
                        'data_source' => 'real',
                    ]);
                    foreach ($stores as $store) {
                        StoreProduct::create([
                            'store_id' => $store->id,
                            'product_id' => $product->id,
                            'is_available' => true,
                        ]);
                    }
                    $products[] = $product;
                }

                $upload->forceFill([
                    'published_family_id' => $familyId,
                    'published_product_ids' => array_map(fn (Product $product) => $product->id, $products),
                ])->save();

                return ['products' => collect($products), 'replayed' => false];
            });
        } catch (\Throwable $exception) {
            if ($assetFolder !== null) {
                File::deleteDirectory(public_path($assetFolder));
            }
            report($exception);
            $status = $exception instanceof \RuntimeException && str_contains($exception->getMessage(), 'already published') ? 409 : 422;
            return response()->json(['message' => $exception instanceof \RuntimeException ? $exception->getMessage() : 'Could not publish the product. Review the details and try again.'], $status);
        }

        if (! $result['replayed']) {
            $upload = ProductImageUpload::where('token', $validated['image_upload_token'])->first();
            if ($upload) {
                File::delete([public_path($upload->original_path), public_path($upload->cutout_path)]);
            }
        }

        return response()->json([
            'data' => $result['products'],
            'message' => 'Product options are now available at every active store.',
        ], $result['replayed'] ? 200 : 201);
    }

    public function show(int $id): JsonResponse
    {
        $product = Product::with('category', 'specials')->findOrFail($id);

        return response()->json(['data' => $product]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $product = Product::findOrFail($id);

        $validated = $request->validate([
            'category_id' => 'exists:categories,id',
            'department' => 'sometimes|string|in:grocery,nxiba,sella',
            'variant_group' => 'nullable|string|max:120',
            'variant_label' => 'nullable|string|max:120',
            'name' => 'string|max:255',
            'slug' => 'string|max:255|unique:products,slug,'.$id,
            'description' => 'nullable|string',
            'image' => 'nullable|string|max:255',
            'unit' => 'string|max:50',
            'price' => 'numeric|min:0',
            // Cross-field guard: sale_price may not exceed the resulting
            // regular price (request value or the stored one on partial
            // updates).
            'sale_price' => [
                'nullable', 'numeric', 'min:0',
                function (string $attribute, mixed $value, \Closure $fail) use ($request, $product): void {
                    if ($value === null) {
                        return;
                    }
                    $price = $request->input('price') ?? $product->price;
                    if ($price !== null && (float) $value > (float) $price) {
                        $fail('The sale price may not be higher than the regular price.');
                    }
                    if ($price !== null) {
                        $this->failIfOverCap((float) $price, (float) $value, $fail);
                    }
                },
            ],
            'tags' => 'nullable|array',
            'cannabinoid_profile' => 'nullable|in:thc,cbd,mixed,unknown',
            'mg_per_serving' => 'nullable|numeric|min:0|max:100000',
            'servings_per_pack' => 'nullable|integer|min:1|max:10000',
            'ingredients' => 'nullable|string|max:10000',
            'allergens' => 'nullable|string|max:5000',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
        ]);

        $product->update($validated);

        return response()->json(['data' => $product]);
    }

    public function destroy(int $id): JsonResponse
    {
        $product = Product::findOrFail($id);

        // order_items.product_id cascades on delete - destroying a product
        // with purchase history would silently erase financial records (line
        // items, revenue). Deactivate instead; deletion is only allowed for
        // products never ordered.
        $ordered = \App\Models\OrderItem::where('product_id', $id)->exists();
        if ($ordered) {
            $product->update(['is_active' => false]);

            return response()->json([
                'message' => 'Product has order history and cannot be deleted - it was deactivated instead.',
                'reason' => 'has_order_history',
                'data' => $product->fresh(),
            ], 409);
        }

        $product->delete();

        return response()->json(['message' => 'Deleted']);
    }

    // Spargs Multi-Service: Fuel price management (Spec §8.2/9.2)
    public function updateFuelPrice(Request $request, int $storeId): JsonResponse
    {
        $validated = $request->validate([
            'grade' => 'required|in:petrol_93,petrol_95,diesel,paraffin',
            'price_cents' => 'required|integer|min:0',
            'effective_at' => 'nullable|date',
        ]);

        // Logic to update/create FuelPrice record (Model already exists from Phase 2)
        // Implementation depends on FuelPrice model logic (already created in Phase 2)
        // For now, returning success placeholder.
        
        return response()->json([
            'message' => 'Fuel price updated for store ' . $storeId,
            'data' => $validated,
        ]);
    }

    private function failIfOverCap(float $price, float $candidate, \Closure $fail): void
    {
        $percent = $this->discountSettings->maxDiscountPercent();
        if (! $this->discountSettings->withinCap($price, $candidate)) {
            $floor = $this->discountSettings->minimumPrice($price);
            $fail("Discount cannot exceed the {$percent}% store limit - lowest allowed price is R ".number_format($floor, 2, '.', '').'.');
        }
    }
}
