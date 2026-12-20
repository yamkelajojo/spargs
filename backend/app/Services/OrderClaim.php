<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Rider;
use App\Models\Store;
use Illuminate\Support\Facades\DB;

class OrderClaim
{
    private OrderStateMachine $stateMachine;

    private StockReservationService $reservations;

    public function __construct(OrderStateMachine $stateMachine, StockReservationService $reservations)
    {
        $this->stateMachine = $stateMachine;
        $this->reservations = $reservations;
    }

    public function claim(Order $order, Rider $rider, Store $store): ClaimResult
    {
        $start = microtime(true);

        $claimed = DB::transaction(function () use ($order, $rider, $store) {
            $query = Order::where('id', $order->id)
                ->whereNull('rider_id')
                ->whereIn('status', OrderStatus::dispatchable())
                ->lockForUpdate();

            // SKIP LOCKED lets concurrent claimants race without blocking —
            // first to claim wins. Not supported by SQLite (tests), so only
            // request it on databases that implement it.
            if (in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb', 'pgsql'], true)) {
                $query = $query->lock('FOR UPDATE SKIP LOCKED');
            }

            $fresh = $query->first();

            if (! $fresh) {
                return false;
            }

            // Lock the rider row and enforce the per-rider concurrency cap.
            // Without this, dispatch selects the same "available" rider for
            // every pending order and the rider accumulates an unbounded
            // number of simultaneous orders.
            $lockedRider = Rider::where('id', $rider->id)->lockForUpdate()->first();
            if (! $lockedRider || $this->riderAtOrderLimit($lockedRider)) {
                return false;
            }

            $this->stateMachine->transition($fresh, OrderStatus::Preparing, $lockedRider->user, [
                'rider_id' => $lockedRider->id,
                'store_id' => $store->id,
            ]);

            $fresh->rider_id = $lockedRider->id;
            $fresh->store_id = $store->id;
            $fresh->save();

            $this->reservations->reserve($fresh, clamp: true);

            return true;
        });

        $elapsed = (int) round((microtime(true) - $start) * 1000);

        return new ClaimResult($order->fresh(), $elapsed, $claimed);
    }

    /**
     * True when the rider already holds the maximum number of active orders
     * (confirmed/preparing/out_for_delivery) allowed by dispatch policy.
     * Shared with ManualDispatch::reassign so every assignment path enforces
     * the same concurrency policy.
     */
    public function riderAtOrderLimit(Rider $rider): bool
    {
        $max = (int) config('dispatch.max_concurrent_orders_per_rider', 1);

        if ($max < 1) {
            return false; // Unlimited batching explicitly configured
        }

        $active = Order::where('rider_id', $rider->id)
            ->whereIn('status', OrderStatus::activeForRider())
            ->count();

        return $active >= $max;
    }
}
