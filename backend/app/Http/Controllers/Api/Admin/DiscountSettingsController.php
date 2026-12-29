<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\DiscountSettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DiscountSettingsController extends Controller
{
    public function __construct(private readonly DiscountSettingsService $discountSettings)
    {
    }

    public function show(): JsonResponse
    {
        $percent = $this->discountSettings->maxDiscountPercent();

        return response()->json([
            'data' => [
                'max_discount_percent' => $percent,
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'max_discount_percent' => 'required|integer|min:1|max:100',
        ]);

        $percent = $this->discountSettings->setMaxDiscountPercent(
            (int) $validated['max_discount_percent'],
        );

        return response()->json([
            'message' => 'Store discount limit updated.',
            'data' => [
                'max_discount_percent' => $percent,
            ],
        ]);
    }
}
