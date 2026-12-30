<?php

namespace App\Services;

use App\Enums\EventType;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Jobs\RetryDispatch;
use App\Models\Order;
use App\Models\Product;
use App\Models\Promotion;
use App\Models\PromotionRedemption;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderIntake
{
    private PricingService $pricingService;

    private OrderStateMachine $stateMachine;

    private DispatchService $dispatchService;

    private DispatchPolicy $dispatchPolicy;

    private OrderCartPolicy $cartPolicy;

    private StoreFulfillmentService $fulfillmentService;

    private RetailOrderService $retailOrders;

    public function __construct(
        PricingService $pricingService,
        OrderStateMachine $stateMachine,
        DispatchService $dispatchService,
        DispatchPolicy $dispatchPolicy,
        OrderCartPolicy $cartPolicy,
        StoreFulfillmentService $fulfillmentService,
        RetailOrderService $retailOrders,
    ) {
        $this->pricingService = $pricingService;
        $this->stateMachine = $stateMachine;
        $this->dispatchService = $dispatchService;
        $this->dispatchPolicy = $dispatchPolicy;
        $this->cartPolicy = $cartPolicy;
        $this->fulfillmentService = $fulfillmentService;
        $this->retailOrders = $retailOrders;
    }

    public function place(array $validated, User $customer): OrderIntakeResult
    {
        return DB::transaction(function () use ($validated, $customer) {
            // Serialize concurrent placements for this customer. Without it,
            // two in-flight requests sharing an idempotency key both miss the
            // replay check below and the loser dies on the unique index (a
            // 500) instead of replaying the winner's order.
            $customer = User::whereKey($customer->getKey())->lockForUpdate()->firstOrFail();

            $idempotencyKey = $validated['idempotency_key'] ?? null;

            // Replay: the same checkout attempt (network retry, double tap,
            // second tab) must return the original order, not create another.
            if (is_string($idempotencyKey) && $idempotencyKey !== '') {
                $existing = Order::where('idempotency_key', $idempotencyKey)
                    ->with('items')
                    ->first();

                if ($existing !== null) {
                    if ((int) $existing->customer_id !== (int) $customer->id) {
                        throw new \InvalidArgumentException('This checkout key was already used.');
                    }

                    return $this->replay($existing);
                }
            }

            $subtotal = 0;
            $orderItems = [];

            // Consolidate duplicate product entries to enforce quantity caps
            $consolidated = [];
            foreach ($validated['items'] as $item) {
                $pid = (int) $item['product_id'];
                $consolidated[$pid] = ($consolidated[$pid] ?? 0) + (int) $item['quantity'];
            }
            $retail = $this->retailOrders->describe(array_keys($consolidated), $validated);

            // Resolve fulfilment before pricing: a store's specials only
            // apply at that store, so the price needs to know the store.
            $fulfilmentMethod = $validated['fulfilment_method'] ?? 'delivery';

            if ($fulfilmentMethod === 'pickup') {
                $fulfillmentResult = $this->fulfillmentService->resolveForPickup($consolidated, isset($validated['store_id']) ? (int) $validated['store_id'] : null);
            } else {
                $customerLat = (float) $validated['delivery_latitude'];
                $customerLng = (float) $validated['delivery_longitude'];
                $fulfillmentResult = $this->fulfillmentService->resolve($consolidated, $customerLat, $customerLng, $retail['required_services']);
            }

            if (! $fulfillmentResult->success) {
                throw new \InvalidArgumentException($fulfillmentResult->reason ?? 'Cannot fulfill order from any store');
            }

            $fulfillmentStore = $fulfillmentResult->store;
            $this->retailOrders->checkStore($fulfillmentStore, $retail, $fulfilmentMethod);

            $paymentMethod = $validated['payment_method'] ?? 'cash_on_delivery';

            foreach ($consolidated as $productId => $quantity) {
                $product = Product::with('specials')->findOrFail($productId);
                if (! $product->is_active) {
                    throw new \InvalidArgumentException("Product {$product->name} is not available");
                }
                if ($product->age_restricted && ! ($validated['age_confirmed'] ?? false)) {
                    throw new \InvalidArgumentException('Confirm that you are 18 or older to order age-restricted items.');
                }
                if ($quantity > 8) {
                    throw new \InvalidArgumentException("Quantity for {$product->name} exceeds maximum of 8");
                }
                $priced = $this->pricingService->resolve($product, $product->specials, $fulfillmentStore->id);
                $price = $priced['final_price'];
                $total = $price * $quantity;
                $subtotal += $total;

                $orderItems[] = [
                    'product_id' => $product->id,
                    'quantity' => $quantity,
                    'unit_price' => $price,
                    'total_price' => $total,
                    'discount_rule' => $priced['winning_source'],
                    'special_id' => $priced['winning_special_id'],
                    'original_unit_price' => $priced['original_price'],
                    'discount_percent' => $priced['discount_percent'],
                    'sale_name' => $priced['sale_name'],
                    'product_snapshot' => [
                        'name' => $product->name,
                        'image' => $product->image,
                        'unit' => $product->unit,
                        'slug' => $product->slug,
                        'original_price' => $priced['original_price'],
                        'discount_rule' => $priced['winning_source'],
                        'discount_percent' => $priced['discount_percent'],
                        'sale_name' => $priced['sale_name'],
                        'winning_special_id' => $priced['winning_special_id'],
                    ],
                ];
            }

            // The customer who collects pays no delivery fee; delivering an
            // order at or above the free-delivery threshold is free too. The
            // same rule is advertised to clients by /api/pricing.
            $deliveryFee = $fulfilmentMethod === 'pickup'
                ? 0.0
                : ($subtotal >= (float) config('dispatch.free_delivery_threshold', 350)
                    ? 0.0
                    : (float) config('dispatch.delivery_fee', 0));

            // Redeem inside the placement transaction: a failure later in this
            // transaction rolls the used_count increment back too.
            $promotion = null;
            $discountCents = 0;
            if (! empty($validated['promotion_code'])) {
                [$promotion, $discountCents] = $this->redeemPromotion($validated['promotion_code'], $subtotal);
            }
            $discount = $discountCents / 100;
            $total = max(0.0, $subtotal + $deliveryFee - $discount);

            // Retry order number generation on collision. The insert runs in a
            // nested transaction (savepoint) so a duplicate-key rollback doesn't
            // poison the outer transaction on databases like PostgreSQL where
            // any failed statement aborts the whole transaction.
            $attempts = 0;
            do {
                $orderNumber = 'CS-'.now()->format('Ymd').'-'.strtoupper(Str::random(4));
                try {
                    $order = DB::transaction(function () use ($orderNumber, $idempotencyKey, $customer, $fulfillmentStore, $validated, $subtotal, $deliveryFee, $discount, $total, $fulfilmentMethod, $promotion, $retail, $paymentMethod) {
                        return Order::create([
                            'order_number' => $orderNumber,
                            'idempotency_key' => $idempotencyKey ?: null,
                            'customer_id' => $customer->id,
                            'store_id' => $fulfillmentStore->id,
                            'status' => OrderStatus::Pending,
                            'payment_status' => PaymentStatus::Pending,
                            'payment_method' => $paymentMethod,
                            'promotion_id' => $promotion?->id,
                            'promotion_code' => $promotion?->code,
                            'fulfilment_method' => $fulfilmentMethod,
                            'service' => $retail['service'],
                            'service_group' => $retail['service_group'],
                            'pickup_point' => $retail['pickup_point'],
                            'delivery_address' => $fulfilmentMethod === 'delivery' ? $validated['delivery_address'] : null,
                            'delivery_latitude' => $fulfilmentMethod === 'delivery' ? $validated['delivery_latitude'] : null,
                            'delivery_longitude' => $fulfilmentMethod === 'delivery' ? $validated['delivery_longitude'] : null,
                            'delivery_notes' => $validated['delivery_notes'] ?? null,
                            'subtotal' => $subtotal,
                            'delivery_fee' => $deliveryFee,
                            'discount' => $discount,
                            'total' => $total,
                            'checkout_expires_at' => in_array($paymentMethod, \App\Enums\PaymentMethod::onlineValues(), true) ? now()->addMinutes(15) : null,
                        ]);
                    });
                    break;
                } catch (QueryException $e) {
                    if (str_contains($e->getMessage(), 'order_number') && $attempts < 5) {
                        $attempts++;

                        continue;
                    }
                    throw $e;
                }
            } while (true);

            foreach ($orderItems as $oi) {
                $order->items()->create($oi);
            }

            if ($promotion !== null) {
                PromotionRedemption::create([
                    'promotion_id' => $promotion->id,
                    'order_id' => $order->id,
                    'customer_id' => $customer->id,
                    'discount_cents' => $discountCents,
                ]);
            }

            // Recheck the manager-controlled availability flag while placing.
            // Quantity is intentionally not tracked by this ordering gateway.
            $freshAvailability = $fulfilmentMethod === 'pickup'
                ? $this->fulfillmentService->resolveForPickup($consolidated, $fulfillmentStore->id)
                : $this->fulfillmentService->resolve($consolidated, (float) $validated['delivery_latitude'], (float) $validated['delivery_longitude'], $retail['required_services']);
            if (! $freshAvailability->success || (int) $freshAvailability->store?->id !== (int) $fulfillmentStore->id) {
                throw new \InvalidArgumentException('An item was marked out of stock. Review your cart and try again.');
            }

            if (in_array($paymentMethod, \App\Enums\PaymentMethod::onlineValues(), true)) {
                return new OrderIntakeResult(
                    order: $order->fresh()->load('items'),
                    dispatchStatus: 'payment_required',
                    storeId: $order->store_id,
                );
            }

            $this->stateMachine->transition($order, OrderStatus::Confirmed, null, [
                'event_type' => EventType::OrderPlaced->value,
            ]);

            $dispatchedOrder = $order->fresh();

            // Pickup orders never enter the rider dispatch pipeline: the store
            // prepares the order and marks it Ready for collection (Ready →
            // Delivered closes the loop when the customer collects).
            if ($fulfilmentMethod === 'pickup') {
                if ($this->cartPolicy->shouldClearAfterPlacement($dispatchedOrder)) {
                    $customer->cartItems()->whereIn('product_id', array_keys($consolidated))->delete();
                }

                return new OrderIntakeResult(
                    order: $dispatchedOrder->fresh()->load('items'),
                    dispatchStatus: 'pickup',
                    claimLatencyMs: null,
                    riderId: null,
                    storeId: $dispatchedOrder->store_id,
                );
            }

            $dispatchResult = $this->dispatchService->dispatch($dispatchedOrder);

            if ($this->cartPolicy->shouldClearAfterPlacement($dispatchedOrder)) {
                $customer->cartItems()->whereIn('product_id', array_keys($consolidated))->delete();
            }

            if ($dispatchResult['status'] === 'retrying') {
                RetryDispatch::dispatch($dispatchedOrder)
                    ->delay(now()->addSeconds($this->dispatchPolicy->retryIntervalSeconds()));
            }

            return new OrderIntakeResult(
                order: $dispatchedOrder->fresh()->load('items'),
                dispatchStatus: $dispatchResult['status'],
                claimLatencyMs: $dispatchResult['claim_latency_ms'] ?? null,
                riderId: $dispatchResult['rider_id'] ?? null,
                storeId: $dispatchResult['store_id'] ?? null,
            );
        });
    }

    /**
     * Redeem a promotion for this order inside the placement transaction.
     * The conditional UPDATE keeps the max_uses cap race-safe; the redemption
     * row ties the use to the order so cancellation can release it.
     *
     * @return array{0: Promotion, 1: int} the promotion and discount in cents
     */
    private function redeemPromotion(string $code, float $subtotal): array
    {
        $promo = Promotion::where('code', strtoupper(trim($code)))
            ->where('is_active', true)
            ->first();

        if (! $promo) {
            throw new \InvalidArgumentException('Invalid promo code');
        }

        if ($promo->expires_at && $promo->expires_at->isPast()) {
            throw new \InvalidArgumentException('Promo code expired');
        }

        $subtotalCents = (int) round($subtotal * 100);

        if ($subtotalCents < (int) $promo->min_order_cents) {
            throw new \InvalidArgumentException(
                'Order does not meet the promo minimum of R'.number_format($promo->min_order_cents / 100, 2)
            );
        }

        $redeemed = Promotion::where('id', $promo->id)
            ->when($promo->max_uses !== null, fn ($query) => $query->where('used_count', '<', $promo->max_uses))
            ->increment('used_count');

        if ($redeemed === 0) {
            throw new \InvalidArgumentException('Promo code fully redeemed');
        }

        $discountCents = $promo->type === 'percentage'
            ? (int) floor($subtotalCents * (int) $promo->value / 100)
            : (int) $promo->value;

        return [$promo, min($discountCents, $subtotalCents)];
    }

    /**
     * Shape a replayed order like a fresh placement so the client can render
     * the same confirmation without re-dispatching or re-reserving stock.
     */
    private function replay(Order $order): OrderIntakeResult
    {
        return new OrderIntakeResult(
            order: $order,
            dispatchStatus: $order->status === OrderStatus::Pending
                ? 'payment_required'
                : ($order->fulfilment_method === 'pickup'
                ? 'pickup'
                : ($order->rider_id !== null ? 'assigned' : 'retrying')),
            claimLatencyMs: null,
            riderId: $order->rider_id,
            storeId: $order->store_id,
        );
    }
}
