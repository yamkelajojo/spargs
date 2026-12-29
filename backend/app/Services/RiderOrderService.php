<?php

namespace App\Services;

use App\Enums\EventType;
use App\Enums\GameEvent;
use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Rider;
use App\Models\Store;
use App\Models\StoreProduct;
use Illuminate\Support\Facades\DB;

class RiderOrderService
{
    private OrderStateMachine $stateMachine;

    private GamificationService $gamification;

    private OrderClaim $orderClaim;

    public function __construct(
        OrderStateMachine $stateMachine,
        GamificationService $gamification,
        OrderClaim $orderClaim,
    ) {
        $this->stateMachine = $stateMachine;
        $this->gamification = $gamification;
        $this->orderClaim = $orderClaim;
    }

    public function claim(Rider $rider, int $orderId): ?Order
    {
        if (! $rider->is_available || $rider->suspended_at !== null || $rider->approved_at === null) {
            return null;
        }

        $order = Order::findOrFail($orderId);

        if ($order->rider_id !== null || ! in_array($order->status, OrderStatus::dispatchable(), true)) {
            return null;
        }

        // Pickup orders have no rider in their lifecycle at all.
        if ($order->fulfilment_method === 'pickup') {
            return null;
        }

        // For retrying orders store_id is null until claimed; allow any rider if order has no store
        // For confirmed orders with store_id set, enforce rider's store matches
        if ($order->store_id !== null && $order->store_id !== $rider->store_id) {
            return null;
        }

        // For null store_id (retrying/unassigned), validate rider's store is eligible for delivery location
        if ($order->store_id === null) {
            $policy = app(DispatchPolicy::class);
            $eligible = $policy->eligibleStores((float) $order->delivery_latitude, (float) $order->delivery_longitude);
            if (! $eligible->contains(fn ($sd) => $sd['store']->id === $rider->store_id)) {
                return null;
            }
            // Also ensure rider is eligible (available, radius, not suspended)
            $store = Store::find($rider->store_id);
            if (! $store) {
                return null;
            }
            $distanceEntry = $eligible->firstWhere(fn ($sd) => $sd['store']->id === $rider->store_id);
            $distance = $distanceEntry['distance_km'] ?? 0;
            $eligibleRider = $policy->eligibleRider($store, (float) $distance);
            if (! $eligibleRider || $eligibleRider->id !== $rider->id) {
                return null;
            }
        }

        $store = Store::find($rider->store_id);
        if (! $store) {
            return null;
        }

        $claimResult = $this->orderClaim->claim($order, $rider, $store);

        return $claimResult->claimed ? $claimResult->order : null;
    }

    /**
     * Mark specific order items as bought at the store.
     *
     * Idempotency is per ITEM (order_items.bought_at flips from NULL inside a
     * conditional UPDATE), so:
     *  - partial batches can be continued in later calls,
     *  - concurrent calls cannot mark the same order item bought twice,
     *  - store availability is locked and checked before any bought marker.
     */
    public function markItemsBought(Rider $rider, int $orderId, ?array $itemIds = null): Order
    {
        $order = Order::where('id', $orderId)
            ->where('rider_id', $rider->id)
            ->firstOrFail();

        $itemsToProcess = $itemIds !== null && $itemIds !== []
            ? $order->items->whereIn('id', $itemIds)
            : $order->items;

        if ($itemsToProcess->isEmpty()) {
            return $order;
        }

        DB::transaction(function () use ($order, $itemsToProcess, $rider) {
            // Lock the order row and require it to still be actively picked.
            // Stock must never be decremented for a cancelled or already
            // delivered order. Locking serialises against OrderController::cancel
            // and DeliveryConfirmation (both lock the order row), and the
            // status re-check under the lock means a rider's stale screen
            // cannot poison inventory on a dead order.
            $freshOrder = Order::whereKey($order->getKey())->lockForUpdate()->firstOrFail();
            if ($freshOrder->status !== OrderStatus::Preparing) {
                throw new \InvalidArgumentException(
                    'Cannot mark items as bought: order is '.$freshOrder->status->value
                );
            }

            $resolved = [];
            $unavailable = [];

            // Resolve every store-product row and inspect availability before
            // writing bought markers. If any requested item is unavailable,
            // the whole order is cancelled and the normal cancellation flow
            // notifies the customer and refunds a captured card payment.
            foreach ($itemsToProcess as $item) {
                if (! $item->store_product_id) {
                    $sp = StoreProduct::where('store_id', $freshOrder->store_id)
                        ->where('product_id', $item->product_id)
                        ->lockForUpdate()
                        ->first();
                    if ($sp) {
                        $item->store_product_id = $sp->id;
                        $item->save();
                    }
                } else {
                    $sp = StoreProduct::whereKey($item->store_product_id)->lockForUpdate()->first();
                }

                if (! $sp) {
                    $unavailable[] = [
                        'product_id' => $item->product_id,
                        'name' => $item->product_snapshot['name'] ?? "Product {$item->product_id}",
                    ];
                    continue;
                }

                if (! $sp->is_available) {
                    $unavailable[] = [
                        'product_id' => $sp->product_id,
                        'name' => $item->product_snapshot['name'] ?? "Product {$sp->product_id}",
                    ];
                    continue;
                }

                $resolved[] = $item;
            }

            if ($unavailable !== []) {
                $this->stateMachine->transition($freshOrder, OrderStatus::Cancelled, $rider->user, [
                    'reason' => 'An ordered item was unavailable when the rider arrived at the store.',
                    'source' => 'rider_item_unavailable',
                    'unavailable_items' => $unavailable,
                ]);

                return ['cancelled' => true, 'items' => collect()];
            }

            $marked = collect();
            foreach ($resolved as $item) {
                // Claim the item atomically: the conditional UPDATE only matches
                // rows still unbought, so concurrent calls and repeat calls can
                // never record the same item twice.
                $claimed = OrderItem::where('id', $item->id)
                    ->whereNull('bought_at')
                    ->update(['bought_at' => now()]) > 0;

                if (! $claimed) {
                    continue; // Already bought (earlier call or lost race)
                }

                $marked->push($item);
            }

            if ($marked->isNotEmpty()) {
                $freshOrder->activityLogs()->create([
                    'event_type' => EventType::ItemsBought->value,
                    'user_id' => $freshOrder->rider->user_id,
                    'old_status' => $freshOrder->status->value,
                    'new_status' => $freshOrder->status->value,
                    'metadata' => [
                        'item_ids' => $marked->pluck('id')->values()->all(),
                    ],
                    'created_at' => now(),
                ]);
            }

            return ['cancelled' => false, 'items' => $marked];
        });

        return $order->fresh(['items']);
    }

    public function advanceStatus(Rider $rider, int $orderId, OrderStatus $to): Order
    {
        $order = Order::where('id', $orderId)
            ->where('rider_id', $rider->id)
            ->firstOrFail();

        // Riders must mark mapped items bought before leaving the store. The
        // online gateway tracks store availability, not physical quantities.
        if ($to === OrderStatus::OutForDelivery) {
            $unbought = $order->items()
                ->whereNull('bought_at')
                ->whereNotNull('store_product_id')
                ->count();
            if ($unbought > 0) {
                throw new \InvalidArgumentException(
                    "Cannot leave the store: {$unbought} item(s) have not been marked as bought"
                );
            }
        }

        $freshRider = Rider::where('id', $rider->id)->lockForUpdate()->first();
        $wasFirstDelivery = ($freshRider->total_deliveries ?? 0) === 0;

        $this->stateMachine->transition($order, $to, $rider->user);

        if ($to === OrderStatus::Delivered) {
            $this->gamification->handleEvent($freshRider, GameEvent::DeliveryCompleted);
            if ($wasFirstDelivery) {
                $this->gamification->handleEvent($freshRider->fresh(), GameEvent::FirstDelivery);
            }
        }

        return $order->fresh();
    }
}
