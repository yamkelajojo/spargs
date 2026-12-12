<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Rider;
use App\Services\AuditService;
use App\Services\ManualDispatch;
use App\Services\StoreContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreDispatchController extends Controller
{
    public function __construct(
        private ManualDispatch $manualDispatch,
        private StoreContext $storeContext,
        private AuditService $audit,
    ) {}

    public function pending(Request $request): JsonResponse
    {
        $store = $this->storeContext->resolve($request->user(), $request->query('store_id') !== null ? (int) $request->query('store_id') : null);

        return response()->json(['data' => $this->manualDispatch->pendingForStore($store)]);
    }

    public function riders(Request $request): JsonResponse
    {
        $store = $this->storeContext->resolve(
            $request->user(),
            $request->query('store_id') !== null ? (int) $request->query('store_id') : null,
        );

        $riders = Rider::where('store_id', $store->id)
            ->where('is_available', true)
            ->whereNull('suspended_at')
            ->whereNotNull('approved_at')
            ->with('user:id,name,email,is_active')
            ->get()
            ->filter(fn (Rider $r) => $r->user && $r->user->is_active)
            ->values()
            // Payroll data is not dispatch data.
            ->map(fn (Rider $r) => $r->makeHidden(['banking_details']));

        return response()->json(['data' => $riders]);
    }

    public function dispatch(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'rider_id' => 'required|exists:riders,id',
            'store_id' => 'nullable|integer|exists:stores,id',
        ]);

        $store = $this->storeContext->resolve($request->user(), $validated['store_id'] ?? null);
        $order = Order::findOrFail($id);

        if ($order->store_id !== null && $order->store_id !== $store->id) {
            return response()->json(['message' => 'Order does not belong to this store', 'reason' => 'wrong_store'], 403);
        }

        $rider = Rider::findOrFail($validated['rider_id']);

        $result = $this->manualDispatch->dispatchToRider($order, $rider, $store);

        if (is_array($result)) {
            return response()->json(['message' => 'Cannot dispatch order', 'reason' => $result['reason']], 409);
        }

        if (! $result->claimed) {
            return response()->json(['message' => 'Order already claimed', 'reason' => 'order_already_claimed'], 409);
        }

        $this->audit->logManualDispatch($request->user(), $order->id, $rider->id, ['store_id' => $store->id]);

        return response()->json(['data' => $result->order->fresh()->load('items', 'rider.user', 'store')]);
    }

    public function reassign(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'rider_id' => 'required|exists:riders,id',
            'store_id' => 'nullable|integer|exists:stores,id',
        ]);

        $store = $this->storeContext->resolve($request->user(), $validated['store_id'] ?? null);
        $order = Order::where('id', $id)->where('store_id', $store->id)->firstOrFail();

        $previousRiderId = $order->rider_id;
        $result = $this->manualDispatch->reassign($order, Rider::findOrFail($validated['rider_id']));

        if (is_array($result)) {
            return response()->json(['message' => 'Cannot reassign order', 'reason' => $result['reason']], 409);
        }

        $this->audit->logOrderReassigned($request->user(), $order->id, (int) $validated['rider_id'], $previousRiderId);

        return response()->json(['data' => $result->load('items', 'rider.user', 'store')]);
    }
}
