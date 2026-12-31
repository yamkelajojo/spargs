<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\PaymentIntent;
use App\Services\PaymentService;
use App\Services\StoreContext;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

/**
 * Stripe-shaped payment endpoints. The gateway behind them is simulated in
 * v1; the HTTP contract stays the same when the real driver lands.
 */
class PaymentController extends Controller
{
    public function __construct(private PaymentService $payments, private StoreContext $storeContext) {}

    public function createIntent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_id' => 'required|integer|exists:orders,id',
            'idempotency_key' => 'required|string|max:120',
            // Deterministic mock hook, mirrors Stripe's test cards.
            'test_outcome' => 'nullable|in:success,decline',
        ]);

        $order = Order::findOrFail($validated['order_id']);

        if (! $order->requiresOnlinePayment()) {
            return response()->json(['message' => 'This order does not require online payment.'], 422);
        }

        if ($request->user()->cannot('view', $order)) {
            return response()->json(['message' => 'Not your order'], 403);
        }

        $metadata = [];
        if (($validated['test_outcome'] ?? 'success') === 'decline') {
            $metadata['test_outcome'] = 'decline';
        }

        try {
            $intent = $this->payments->createIntent(
                $order,
                $request->user(),
                $validated['idempotency_key'],
                $metadata,
            );
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (AuthorizationException $e) {
            return response()->json(['message' => $e->getMessage()], 403);
        }

        return response()->json(['data' => $intent], 201);
    }

    public function confirm(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'payment_intent_id' => 'required|string|max:120',
            'client_secret' => 'required|string|max:255',
        ]);

        $intent = PaymentIntent::where('provider_intent_id', $validated['payment_intent_id'])
            ->with('order')
            ->firstOrFail();

        if ($request->user()->cannot('view', $intent->order)) {
            return response()->json(['message' => 'Not your order'], 403);
        }

        try {
            $intent = $this->payments->confirm($intent, $validated['client_secret'], $request->user());
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (AuthorizationException $e) {
            return response()->json(['message' => $e->getMessage()], 403);
        }

        $order = $intent->order;
        $dispatchStatus = $order->fulfilment_method === 'pickup'
            ? 'pickup'
            : ($order->status->value === 'cancelled'
                ? 'cancelled'
                : ($order->status->value === 'retrying' ? 'retrying' : ($order->rider_id !== null ? 'assigned' : 'confirmed')));

        return response()->json([
            'data' => $intent,
            'dispatch' => [
                'status' => $dispatchStatus,
                'rider_id' => $order->rider_id,
                'store_id' => $order->store_id,
            ],
        ]);
    }

    public function show(Request $request, string $providerIntentId): JsonResponse
    {
        $intent = PaymentIntent::where('provider_intent_id', $providerIntentId)
            ->with('order')
            ->firstOrFail();

        if ($request->user()->cannot('view', $intent->order)) {
            return response()->json(['message' => 'Not your order'], 403);
        }

        $data = $intent->only([
            'provider_intent_id', 'provider', 'status', 'amount_cents', 'currency',
            'confirmed_at', 'refunded_at', 'last_error', 'idempotency_key', 'metadata',
        ]);

        // The client secret authorises the payer to confirm the intent. Riders
        // may see payment state but must never receive the client secret.
        if ($request->user()->role === UserRole::Rider) {
            unset($data['client_secret']);
        } else {
            $data['client_secret'] = $intent->client_secret;
        }

        return response()->json(['data' => $data]);
    }

    /**
     * Staff-initiated refund. Goes through PaymentStateMachine so the order,
     * intent and Transaction audit row all move together.
     */
    public function refund(Request $request, string $providerIntentId): JsonResponse
    {
        $validated = $request->validate([
            'amount_cents' => 'nullable|integer|min:1',
        ]);

        $intent = PaymentIntent::where('provider_intent_id', $providerIntentId)
            ->with('order')
            ->firstOrFail();

        // Chain-wide refunds are for developers; everyone else must operate
        // on the store that owns the order.
        if ($request->user()->role !== UserRole::Developer) {
            $store = $this->storeContext->resolve($request->user());
            if ((int) $intent->order->store_id !== (int) $store->id) {
                return response()->json(['message' => 'Not your store'], 403);
            }
        }

        try {
            $intent = $this->payments->refund(
                $intent,
                $validated['amount_cents'] ?? null,
                $request->user(),
            );
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json(['data' => $intent]);
    }

    /**
     * Stripe webhook receiver, wired but disabled in v1.
     *
     * TODO(stripe): when the Stripe driver is enabled, verify the
     * Stripe-Signature header against payments.drivers.stripe.webhook_secret,
     * then reconcile the PaymentIntent by provider_intent_id. Read the brand
     * through PaymentIntent::resolvedProvider() (or the `provider` accessor),
     * never the raw column, so legacy `simulated` rows stay compatible.
     */
    public function webhook(Request $request): JsonResponse
    {
        if (config('payments.default') !== 'stripe') {
            return response()->json(['message' => 'Stripe webhooks are not enabled in v1.'], 503);
        }

        return response()->json(['message' => 'Stripe webhook handling is not implemented yet.'], 501);
    }
}
