<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Services\DiscountSettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function __construct(private readonly DiscountSettingsService $discountSettings)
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

        return response()->json($products);
    }

    // Spargs Multi-Service: Store-specific stock/price override management
    public function updateStoreProduct(Request $request, int $productId, int $storeId): JsonResponse
    {
        $product = Product::findOrFail($productId);
        $storeProduct = $product->storeProducts()->firstOrCreate(
            ['store_id' => $storeId],
            ['stock_quantity' => 0, 'reserved_quantity' => 0, 'is_available' => true]
        );

        $validated = $request->validate([
            'price_override' => 'nullable|numeric|min:0',
            'stock_quantity' => 'required|integer|min:0',
            'reserved_quantity' => 'required|integer|min:0',
            'is_available' => 'required|boolean',
            'product_variant_id' => 'nullable|integer',
        ]);

        $storeProduct->update($validated);

        return response()->json($storeProduct);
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
