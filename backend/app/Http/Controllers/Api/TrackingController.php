<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\BehavioralTrackingService;
use App\Services\TrackingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TrackingController extends Controller
{
    protected BehavioralTrackingService $tracking;

    protected TrackingService $userTracking;

    public function __construct(BehavioralTrackingService $tracking, TrackingService $userTracking)
    {
        $this->tracking = $tracking;
        $this->userTracking = $userTracking;
    }

    public function view(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => 'nullable|integer',
            'duration_ms' => 'nullable|integer|min:0|max:86400000',
        ]);

        $this->tracking->capture('long_view', [
            'product_id' => $validated['product_id'] ?? null,
            'duration_ms' => $validated['duration_ms'] ?? null,
        ]);

        return response()->json(['status' => 'captured']);
    }

    public function search(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'query' => 'nullable|string|max:255',
            'category_id' => 'nullable|integer',
            'results_count' => 'nullable|integer|min:0|max:1000000',
        ]);

        $this->tracking->capture('search', [
            'query' => $validated['query'] ?? null,
        ]);

        // Signed-in shoppers' searches feed the analytics (popular terms and
        // the terms that found nothing). Guests are never stored, and category
        // taps ride the same endpoint but are filters, not searches.
        $user = $request->user();
        $query = trim((string) ($validated['query'] ?? ''));

        if ($user && $query !== '' && ! str_starts_with($query, 'category:')) {
            $this->userTracking->store(
                $user->id,
                'search',
                null,
                $query,
                ['category_id' => $validated['category_id'] ?? null],
                // Query params arrive as strings: cast before storing.
                array_key_exists('results_count', $validated) ? (int) $validated['results_count'] : null,
            );
        }

        return response()->json(['status' => 'captured']);
    }

    public function contact(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => 'nullable|integer',
        ]);

        $this->tracking->capture('contact', [
            'product_id' => $validated['product_id'] ?? null,
        ]);

        return response()->json(['status' => 'captured']);
    }

    public function storeEvent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_type' => 'required|string|in:product_view,search,add_to_cart,remove_from_cart,checkout',
            'product_id' => 'nullable|integer|exists:products,id',
            'search_query' => 'nullable|string|max:255',
            'metadata' => 'nullable|array',
        ]);

        $customerId = $request->user()->id;

        $event = $this->userTracking->store(
            $customerId,
            $validated['event_type'],
            $validated['product_id'] ?? null,
            $validated['search_query'] ?? null,
            $validated['metadata'] ?? []
        );

        if (! $event) {
            return response()->json(['error' => 'Failed to store event'], 500);
        }

        return response()->json(['success' => true]);
    }

    public function storeBatch(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'events' => 'required|array|max:50',
            'events.*.event_type' => 'required|string|in:product_view,search,add_to_cart,remove_from_cart,checkout',
            'events.*.product_id' => 'nullable|integer|exists:products,id',
            'events.*.search_query' => 'nullable|string|max:255',
            'events.*.metadata' => 'nullable|array',
        ]);

        $customerId = $request->user()->id;
        $stored = $this->userTracking->storeBatch($customerId, $validated['events']);

        return response()->json(['success' => true, 'stored' => $stored]);
    }
}
