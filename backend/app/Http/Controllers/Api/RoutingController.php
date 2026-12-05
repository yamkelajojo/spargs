<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\RoutingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class RoutingController extends Controller
{
    public function __construct(
        private RoutingService $routingService,
    ) {}

    /**
     * Calculate route between two coordinates.
     *
     * GET /api/routing/route?from_lat=...&from_lng=...&to_lat=...&to_lng=...
     */
    public function route(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'from_lat' => 'required|numeric|between:-90,90',
            'from_lng' => 'required|numeric|between:-180,180',
            'to_lat' => 'required|numeric|between:-90,90',
            'to_lng' => 'required|numeric|between:-180,180',
        ]);

        $result = $this->routingService->calculateRoute(
            (float) $validated['from_lat'],
            (float) $validated['from_lng'],
            (float) $validated['to_lat'],
            (float) $validated['to_lng'],
        );

        return response()->json($result->toArray());
    }

    /**
     * Get route geometry (polyline) plus distance, duration and source.
     *
     * calculateRoute() returns geometry and metrics from one router request.
     * When the road router is unavailable, the response contains a labeled
     * Haversine estimate and no route geometry.
     *
     * GET /api/routing/geometry?from_lat=...&from_lng=...&to_lat=...&to_lng=...
     */
    public function geometry(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'from_lat' => 'required|numeric|between:-90,90',
            'from_lng' => 'required|numeric|between:-180,180',
            'to_lat' => 'required|numeric|between:-90,90',
            'to_lng' => 'required|numeric|between:-180,180',
        ]);

        $result = $this->routingService->calculateRoute(
            (float) $validated['from_lat'],
            (float) $validated['from_lng'],
            (float) $validated['to_lat'],
            (float) $validated['to_lng'],
        );

        return response()->json($result->toArray());
    }

    /**
     * Pass a Ferrostar navigation request through to the local Valhalla router.
     *
     * The body is forwarded unchanged (including format, banner/voice flags and
     * any adapter options) so the OSRM response can be handed straight back to
     * the phone without being reshaped.
     *
     * POST /api/routing/navigation-route
     */
    public function navigationRoute(Request $request): JsonResponse
    {
        $body = json_decode($request->getContent(), true);

        if (! is_array($body)
            || ! isset($body['locations'])
            || ! is_array($body['locations'])
            || count($body['locations']) < 2) {
            return response()->json(['error' => 'Invalid navigation route request'], 422);
        }

        try {
            $response = Http::timeout(8)
                ->connectTimeout(2)
                ->withHeaders(['Content-Type' => 'application/json'])
                ->post(rtrim((string) config('routing.valhalla_base_url'), '/').'/route', $body);
        } catch (\Throwable $e) {
            report($e);

            return response()->json(['error' => 'Routing service unavailable'], 502);
        }

        return response()->json($response->json(), $response->status());
    }
}
