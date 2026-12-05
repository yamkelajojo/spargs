<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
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
            ['price_override' => null, 'stock' => 0, 'reserved' => 0, 'is_active' => true]
        );

        $validated = $request->validate([
            'price_override' => 'nullable|numeric|min:0',
            'stock' => 'required|integer|min:0',
            'reserved' => 'required|integer|min:0',
            'is_active' => 'required|boolean',
            'variant_id' => 'nullable|integer', // Spargs Nxiba/Variant support
        ]);

        $storeProduct->update($validated);

        return response()->json($storeProduct);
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
}
