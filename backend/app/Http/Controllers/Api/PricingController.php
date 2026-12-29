<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DiscountSettingsService;
use Illuminate\Http\JsonResponse;

class PricingController extends Controller
{
    public function __construct(private readonly DiscountSettingsService $discountSettings)
    {
    }

    /**
     * Public delivery pricing. Clients render an order summary before the
     * server prices the order, so the displayed fee and free-delivery
     * threshold must come from the same config OrderIntake charges from.
     */
    public function index(): JsonResponse
    {
        $fee = (float) config('dispatch.delivery_fee', 0);
        $threshold = (float) config('dispatch.free_delivery_threshold', 350);

        return response()->json([
            'data' => [
                'delivery_fee' => $fee,
                'delivery_fee_cents' => (int) round($fee * 100),
                'free_delivery_threshold' => $threshold,
                'free_delivery_threshold_cents' => (int) round($threshold * 100),
                'max_discount_percent' => $this->discountSettings->maxDiscountPercent(),
            ],
        ]);
    }
}
