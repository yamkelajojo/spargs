<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FuelPrice;
use App\Models\Store;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FuelPriceController extends Controller
{
    /**
     * Current forecourt price board for a store (defaults to the Kokstad hub).
     * Informational only: there is no fuel order model in v1.
     */
    public function index(Request $request): JsonResponse
    {
        $slug = (string) $request->query('store', 'kokstad-fuel');

        $store = Store::where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        $prices = FuelPrice::where('store_id', $store->id)
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('grade')
            ->get();

        $grades = $prices->map(fn (FuelPrice $price) => [
            'grade' => $price->grade,
            'label' => $price->label,
            'price_cents' => $price->price_cents,
            'price_per_litre' => round($price->price_cents / 100, 2),
            'effective_at' => $price->effective_at?->toISOString(),
        ])->values();

        return response()->json([
            'data' => [
                'store' => $store,
                'grades' => $grades,
                'updated_at' => $grades->pluck('effective_at')->filter()->max(),
            ],
        ]);
    }
}
