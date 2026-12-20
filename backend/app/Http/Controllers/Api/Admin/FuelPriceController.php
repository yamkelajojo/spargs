<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Store;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FuelPriceController extends Controller
{
    public function index(int $store): JsonResponse
    {
        return response()->json(['data' => Store::findOrFail($store)->fuelPrices()->orderBy('sort_order')->get()]);
    }

    public function update(Request $request, int $store, string $grade): JsonResponse
    {
        $validated = $request->validate([
            'label' => 'required|string|max:60',
            'price_cents' => 'required|integer|min:1|max:100000',
            'is_active' => 'required|boolean',
        ]);
        $location = Store::findOrFail($store);
        $price = $location->fuelPrices()->updateOrCreate(
            ['grade' => $grade],
            [...$validated, 'effective_at' => now()],
        );

        return response()->json(['data' => $price]);
    }
}
