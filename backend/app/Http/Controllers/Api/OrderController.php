<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\PlaceOrderRequest;
use App\Http\Requests\ReviewRequest;
use App\Models\Order;
use App\Models\RiderLocation;
use App\Services\DeliveryConfirmation;
use App\Services\GpxService;
use App\Services\OrderCancellationPolicy;
use App\Services\OrderIntake;
use App\Services\OrderStateMachine;
use App\Services\ReviewService;
use App\Services\RoutingService;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class OrderController extends Controller
{
    private OrderStateMachine $stateMachine;

    private DeliveryConfirmation $deliveryConfirmation;

    private OrderIntake $orderIntake;

    private OrderCancellationPolicy $cancellationPolicy;

    private ReviewService $reviewService;

    public function __construct(OrderStateMachine $stateMachine, DeliveryConfirmation $deliveryConfirmation, OrderIntake $orderIntake, OrderCancellationPolicy $cancellationPolicy, ReviewService $reviewService)
    {
        $this->stateMachine = $stateMachine;
        $this->deliveryConfirmation = $deliveryConfirmation;
        $this->orderIntake = $orderIntake;
        $this->cancellationPolicy = $cancellationPolicy;
        $this->reviewService = $reviewService;
    }

    public function index(Request $request): JsonResponse
    {
        $perPage = $request->has('per_page')
            ? max(1, min((int) $request->query('per_page'), 100))
            : 50;

        $paginator = $request->user()->orders()
            ->with(['items.product', 'store', 'rider.user'])
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->query('status')))
            ->orderBy('created_at', $request->query('sort') === 'oldest' ? 'asc' : 'desc')
            ->paginate($perPage);

        $paginator->getCollection()->each(function (Order $order) {
            $this->appendCanCancel($order);
            // Old items only snapshotted name/price: fall back to the live
            // product image so order lists can always show a picture.
            $order->setRelation('items', $order->items->each(function ($item) {
                $snapshot = $item->product_snapshot ?? [];
                if (empty($snapshot['image']) && $item->product !== null) {
                    $snapshot['image'] = $item->product->image;
                    $item->setAttribute('product_snapshot', $snapshot);
                }
                return $item;
            }));
        });

        // Preserve wrapper shape for frontend/mobile; add pagination meta
        if ($request->has('per_page') || $request->has('page')) {
            return response()->json($paginator);
        }

        return response()->json(['data' => $paginator->items(), 'meta' => [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
        ]]);
    }

    public function store(PlaceOrderRequest $request): JsonResponse
    {
        $validated = $request->validated();

        try {
            $result = $this->orderIntake->place($validated, $request->user());
        } catch (\InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (QueryException $e) {
            return response()->json(['message' => 'Could not place order'], 500);
        }

        $order = $result->order->load('items', 'rider.user', 'store');

        return response()->json([
            'data' => $order,
            'dispatch' => [
                'status' => $result->dispatchStatus,
                'claim_latency_ms' => $result->claimLatencyMs,
                'rider_id' => $result->riderId,
                'store_id' => $result->storeId,
                'rider_name' => $order->rider?->user?->name,
                'store_name' => $order->store?->name,
            ],
        ], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $order = Order::with(['items', 'store', 'rider.user', 'activityLogs.user', 'review'])
            ->findOrFail($id);

        if ($request->user()->cannot('view', $order)) {
            return response()->json(['message' => 'Not your order'], 403);
        }

        $this->appendCanCancel($order);

        return response()->json(['data' => $order]);
    }

    private function appendCanCancel(Order $order): void
    {
        $order->can_cancel = $this->cancellationPolicy->customerCanCancel($order);
    }

    public function cancel(Request $request, int $id): JsonResponse
    {
        // Lock the row so a concurrent rider claim/dispatch cannot transition
        // the order between the policy check and our transition (TOCTOU).
        $order = DB::transaction(function () use ($request, $id) {
            $order = Order::where('id', $id)->lockForUpdate()->firstOrFail();

            if ($request->user()->cannot('cancel', $order)) {
                abort(response()->json(['message' => 'Not your order'], 403));
            }

            if (! $this->cancellationPolicy->customerCanCancel($order)) {
                abort(response()->json([
                    'message' => 'This order can no longer be cancelled',
                    'reason' => 'order_not_cancellable',
                    'status' => $order->status->value,
                ], 409));
            }

            $this->stateMachine->transition(
                $order,
                OrderStatus::Cancelled,
                $request->user(),
                ['reason' => $request->input('reason', 'Customer requested cancellation')]
            );

            return $order;
        });

        return response()->json(['data' => $order->fresh()]);
    }

    public function confirmDelivery(Request $request, int $id): JsonResponse
    {
        $order = Order::findOrFail($id);

        if ($request->user()->cannot('confirmDelivery', $order)) {
            return response()->json(['message' => 'Not your order'], 403);
        }

        try {
            $confirmed = $this->deliveryConfirmation->confirm($order, $request->user());
        } catch (\InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage(), 'reason' => 'invalid_transition'], 409);
        }

        return response()->json(['data' => $confirmed]);
    }

    public function review(ReviewRequest $request, int $id): JsonResponse
    {
        $validated = $request->validated();

        $order = Order::findOrFail($id);

        if ($request->user()->cannot('review', $order)) {
            return response()->json(['message' => 'Not your order'], 403);
        }

        $result = $this->reviewService->submitReview(
            $request->user(),
            $id,
            $validated['rating'],
            $validated['comment'] ?? null,
        );

        if (! $result['success']) {
            return response()->json(['message' => $result['message']], 422);
        }

        return response()->json(['data' => $result['order']], 201);
    }

    public function riderLocation(Request $request, int $id): JsonResponse
    {
        $order = Order::findOrFail($id);

        if ($request->user()->cannot('view', $order)) {
            return response()->json(['message' => 'Not your order'], 403);
        }

        if ($order->rider_id === null) {
            return response()->json(['data' => null]);
        }

        $location = RiderLocation::where('rider_id', $order->rider_id)
            ->where('order_id', $order->id)
            ->select('latitude', 'longitude', 'recorded_at')
            ->orderByDesc('recorded_at')
            ->first();

        // Keep pre-trail locations visible for orders recorded before order_id
        // was added to rider_locations.
        if (! $location) {
            $location = RiderLocation::where('rider_id', $order->rider_id)
                ->whereNull('order_id')
                ->select('latitude', 'longitude', 'recorded_at')
                ->orderByDesc('recorded_at')
                ->first();
        }

        if (! $location) {
            return response()->json(['data' => null]);
        }

        return response()->json([
            'data' => [
                'latitude' => (float) $location->latitude,
                'longitude' => (float) $location->longitude,
                'recorded_at' => $location->recorded_at?->toISOString(),
            ],
        ]);
    }

    /**
     * Collect the order-scoped rider trail points in chronological order.
     *
     * @return list<array{latitude: float, longitude: float, recorded_at: ?string}>
     */
    private function collectRiderTrailPoints(Order $order): array
    {
        if ($order->rider_id === null) {
            return [];
        }

        $locations = RiderLocation::where('rider_id', $order->rider_id)
            ->where('order_id', $order->id)
            ->orderByDesc('recorded_at')
            ->limit(120)
            ->get(['latitude', 'longitude', 'accuracy', 'recorded_at'])
            ->reverse()
            ->values();

        return $locations->map(fn (RiderLocation $location) => [
            'latitude' => (float) $location->latitude,
            'longitude' => (float) $location->longitude,
            'recorded_at' => $location->recorded_at?->toISOString(),
        ])->all();
    }

    /**
     * Map-match a trail via the configured router, caching failures aside.
     */
    private function matchRiderTrail(array $points, int $orderId): ?array
    {
        if (count($points) < 2) {
            return null;
        }

        $latestRecordedAt = $points[count($points) - 1]['recorded_at'] ?? null;
        $latest = is_string($latestRecordedAt) && $latestRecordedAt !== ''
            ? strtotime($latestRecordedAt)
            : false;

        if (! $latest) {
            return null;
        }

        $cacheKey = "order-rider-trail:{$orderId}:{$latest}:".count($points);
        try {
            return Cache::remember($cacheKey, now()->addSeconds(10), fn () => app(RoutingService::class)->matchTrace($points));
        } catch (\Throwable $e) {
            report($e);

            return null;
        }
    }

    public function riderTrail(Request $request, int $id): JsonResponse
    {
        $order = Order::findOrFail($id);
        if ($request->user()->cannot('view', $order)) {
            return response()->json(['message' => 'Not your order'], 403);
        }

        if ($order->rider_id === null) {
            return response()->json(['data' => null]);
        }

        $points = $this->collectRiderTrailPoints($order);
        $matched = $this->matchRiderTrail($points, $order->id);

        return response()->json(['data' => array_merge([
            'points' => $points,
            'geometry' => null,
            'geometry_precision' => 5,
            'distance_km' => null,
            'source' => 'gps',
        ], $matched ?? [])]);
    }

    public function riderTrailGpx(Request $request, int $id): \Illuminate\Http\Response
    {
        $order = Order::findOrFail($id);
        if ($request->user()->cannot('view', $order)) {
            abort(response()->json(['message' => 'Not your order'], 403));
        }

        $points = $this->collectRiderTrailPoints($order);
        $matched = $this->matchRiderTrail($points, $order->id);

        $xml = app(GpxService::class)->build(
            $points,
            $matched['geometry'] ?? null,
            $matched['geometry_precision'] ?? RoutingService::VALHALLA_GEOMETRY_PRECISION,
            $order->order_number,
        );

        return response($xml, 200)
            ->header('Content-Type', 'application/gpx+xml; charset=utf-8')
            ->header('Content-Disposition', 'attachment; filename="order-'.$order->id.'-trail.gpx"');
    }
}
