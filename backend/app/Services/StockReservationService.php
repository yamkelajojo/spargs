<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\StoreProduct;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * The single owner of `store_products.reserved_quantity`.
 *
 * Stock has two counters: stock_quantity (physical units) and
 * reserved_quantity (units promised to in-flight orders). Every write to the
 * reservation counter goes through this service so the invariants live in one
 * place:
 *
 *   0 <= reserved_quantity <= stock_quantity
 *
 * and a consumed unit moves both counters in one save, so the MySQL CHECK
 * constraint never sees an intermediate state.
 */
class StockReservationService
{
    /**
     * Check the order's items against available stock, under a row lock.
     *
     * @return array<int, string> Human-readable violations; empty when fine.
     */
    public function availability(Order $order): array
    {
        return $this->violations($order, $this->lockedRows($order));
    }

    /**
     * Bind the order's items to their store stock rows and reserve them.
     *
     * Clamping keeps the soft counter inside physical stock when several
     * orders were placed against the same units before any was claimed; the
     * buy-time check still guards what is actually handed over.
     *
     * @return array<int, string> Violations that blocked reservation (empty on success)
     */
    public function reserve(Order $order, bool $clamp = false): array
    {
        $rows = $this->lockedRows($order);

        if (! $clamp) {
            $violations = $this->violations($order, $rows);
            if ($violations !== []) {
                return $violations;
            }
        }

        foreach ($order->items as $item) {
            $sp = $rows->get($item->product_id);
            if (! $sp) {
                continue;
            }

            if ((int) $item->store_product_id !== $sp->id) {
                $item->store_product_id = $sp->id;
                $item->save();
            }

            $sp->reserved_quantity = min(
                (int) $sp->stock_quantity,
                (int) ($sp->reserved_quantity ?? 0) + (int) $item->quantity,
            );
            $sp->save();
        }

        return [];
    }

    /**
     * Release the reservation of every item that was never bought
     * (cancellation, or a delivery that closed without a buy).
     *
     * @return int Units released
     */
    public function release(Order $order): int
    {
        $released = 0;

        foreach ($order->items as $item) {
            if ($item->bought_at !== null || $item->store_product_id === null) {
                continue;
            }

            $sp = StoreProduct::whereKey($item->store_product_id)->lockForUpdate()->first();
            if (! $sp) {
                continue;
            }

            $before = (int) ($sp->reserved_quantity ?? 0);
            $sp->reserved_quantity = max(0, $before - (int) $item->quantity);
            $sp->save();
            $released += $before - (int) $sp->reserved_quantity;
        }

        return $released;
    }

    /**
     * Collection: reserved units become sold units. Both counters move in one
     * save and each item is marked bought so later release passes skip it.
     *
     * @return int Items consumed
     */
    public function consume(Order $order): int
    {
        $consumed = 0;

        foreach ($order->items as $item) {
            if ($item->bought_at !== null || $item->store_product_id === null) {
                continue;
            }

            $sp = StoreProduct::whereKey($item->store_product_id)->lockForUpdate()->first();
            if (! $sp) {
                continue;
            }

            $this->consumeRow($sp, (int) $item->quantity);
            $item->bought_at = now();
            $item->save();
            $consumed++;
        }

        return $consumed;
    }

    /**
     * A rider bought one item: release its reservation and take the stock
     * together. The caller already holds the locked row and checked it.
     */
    public function consumeItem(StoreProduct $sp, int $quantity): void
    {
        $this->consumeRow($sp, $quantity);
    }

    /**
     * The reserved units the ledger should hold right now, keyed by
     * store_product id. Definition: unbought items of orders still in flight.
     * Reconciliation compares the running counter against this.
     *
     * @return Collection<int, int>
     */
    public function expectedReservations(): Collection
    {
        $activeStatuses = [
            OrderStatus::Confirmed->value,
            OrderStatus::Preparing->value,
            OrderStatus::Ready->value,
            OrderStatus::OutForDelivery->value,
        ];

        return DB::table('order_items')
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->whereIn('orders.status', $activeStatuses)
            ->whereNull('order_items.bought_at')
            ->whereNotNull('order_items.store_product_id')
            ->groupBy('order_items.store_product_id')
            ->select('order_items.store_product_id', DB::raw('SUM(order_items.quantity) as expected_reserved'))
            ->pluck('expected_reserved', 'store_product_id');
    }

    private function consumeRow(StoreProduct $sp, int $quantity): void
    {
        // Both columns in one save: the CHECK constraint
        // (reserved_quantity <= stock_quantity) never sees the intermediate
        // state where stock dropped but the reservation did not.
        $sp->reserved_quantity = max(0, (int) ($sp->reserved_quantity ?? 0) - $quantity);
        $sp->stock_quantity = max(0, (int) $sp->stock_quantity - $quantity);
        $sp->save();
    }

    private function lockedRows(Order $order): Collection
    {
        $productIds = $order->items->pluck('product_id')->unique()->all();
        if ($productIds === []) {
            return collect();
        }

        return StoreProduct::where('store_id', $order->store_id)
            ->whereIn('product_id', $productIds)
            ->lockForUpdate()
            ->get()
            ->keyBy('product_id');
    }

    /**
     * @param  Collection<int, StoreProduct>  $rows
     * @return array<int, string>
     */
    private function violations(Order $order, Collection $rows): array
    {
        $requested = $order->items
            ->groupBy('product_id')
            ->map(fn (Collection $items) => (int) $items->sum('quantity'));

        $violations = [];

        foreach ($requested as $productId => $quantity) {
            $sp = $rows->get($productId);
            $available = $sp
                ? (int) $sp->stock_quantity - (int) ($sp->reserved_quantity ?? 0)
                : 0;

            if ($sp && $available >= $quantity) {
                continue;
            }

            $name = Product::whereKey($productId)->value('name') ?? "Product #{$productId}";
            $violations[] = $name." (requested {$quantity}, available ".max(0, $available).')';
        }

        return $violations;
    }
}
