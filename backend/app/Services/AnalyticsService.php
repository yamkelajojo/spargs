<?php

namespace App\Services;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AnalyticsService
{
    /**
     * Consolidated overview for the analytics page. Sections are filled in
     * one tracer-bullet test at a time; each key always exists so the client
     * can render a stable contract.
     */
    /** Retail days are South African days, whatever the server clock says. */
    private const TIMEZONE = 'Africa/Johannesburg';

    /** Up to a month reads per day; anything longer is too dense, so it reads per week. */
    private const DAILY_LIMIT_DAYS = 31;

    private const DAILY_GRANULARITY = 'day';

    private const WEEKLY_GRANULARITY = 'week';

    /**
     * @param  array{period?: string, start?: string, end?: string, compare?: string, category_id?: int|null}  $filters
     */
    public function getOverview(int $storeId, array $filters = []): object
    {
        $window = $this->resolveWindow($filters);

        $start = $window['start'];
        $end = $window['end'];
        $days = $window['days'];
        $compare = $window['compare'];
        $categoryId = $window['category_id'];
        $granularity = $window['granularity'];

        [$prevStart, $prevEnd] = $this->previousWindow($start, $end, $days, $compare);

        $orders = $this->ordersQuery($storeId, $start, $end, true, $categoryId)->get();

        // Units always come from the line items, so a category filter counts
        // only that category's units instead of the whole basket.
        $units = (int) $this->itemsQuery($storeId, $start, $end, $categoryId)->sum('order_items.quantity');

        // Revenue counts only payments that have actually been received: an
        // online order counts once payment_status is "paid" (cash-on-delivery
        // reaches "paid" when the customer confirms delivery). Unpaid and
        // cancelled orders never inflate paid revenue.
        $paidOrders = $orders->where('payment_status', 'paid');

        $revenue = $categoryId === null
            ? round((float) $paidOrders->sum('total'), 2)
            : round((float) $this->itemsQuery($storeId, $start, $end, $categoryId)
                ->where('orders.payment_status', 'paid')
                ->sum('order_items.total_price'), 2);

        $previousRevenue = 0.0;
        if ($prevStart !== null && $prevEnd !== null) {
            $previousRevenue = $categoryId === null
                ? round((float) $this->ordersQuery($storeId, $prevStart, $prevEnd, true)->get()->where('payment_status', 'paid')->sum('total'), 2)
                : round((float) $this->itemsQuery($storeId, $prevStart, $prevEnd, $categoryId)
                    ->where('orders.payment_status', 'paid')
                    ->sum('order_items.total_price'), 2);
        }

        return (object) [
            'meta' => (object) [
                'period' => $window['period'],
                'start' => $start->toDateString(),
                'end' => $end->copy()->subDay()->toDateString(),
                'days' => $days,
                'granularity' => $granularity,
                'compare' => $compare,
                'category_id' => $categoryId,
                'timezone' => self::TIMEZONE,
            ],
            'kpis' => (object) [
                'revenue' => $revenue,
                'revenue_previous' => $previousRevenue,
                // null means "nothing to compare with" (the previous period had
                // no revenue, or comparison is switched off): the UI shows a
                // neutral state instead of a misleading +100%.
                'revenue_delta_pct' => $compare !== 'none' && $previousRevenue > 0
                    ? round((($revenue - $previousRevenue) / $previousRevenue) * 100, 1)
                    : null,
                'orders' => $orders->count(),
                'units' => $units,
            ],
            'order_mix' => $this->orderMix($orders, $start),
            'cancellations' => $this->cancellations($storeId, $start, $end, $categoryId),
            'delivery' => $this->deliveryPromise($storeId, $start, $end, $categoryId),
            'fleet' => $this->fleet($storeId, $start, $end, $categoryId),
            'search' => $this->searchTerms($start, $end),
            'search_zero' => $this->searchZeroTerms($start, $end),
            'top_products' => $this->topProducts($storeId, $start, $end, $categoryId),
            'categories' => $this->categoryShare($storeId, $start, $end, $prevStart, $prevEnd, $categoryId),
            'timeseries' => $this->timeseries($orders, $storeId, $start, $end, $prevStart, $prevEnd, $categoryId, $granularity),
        ];
    }

    /**
     * Turn the request into an explicit window. Presets are calendar-aligned
     * South African days; a custom start/end pair overrides them entirely.
     *
     * @return array{period: string, start: Carbon, end: Carbon, days: int, granularity: string, compare: string, category_id: int|null}
     */
    private function resolveWindow(array $filters): array
    {
        $now = Carbon::now(self::TIMEZONE);
        $today = $now->copy()->startOfDay();
        $tomorrow = $today->copy()->addDay();

        $period = (string) ($filters['period'] ?? '30d');
        $startInput = trim((string) ($filters['start'] ?? ''));
        $endInput = trim((string) ($filters['end'] ?? ''));

        if ($startInput !== '' && $endInput !== '') {
            $parsedStart = null;
            $parsedEnd = null;
            try {
                $parsedStart = Carbon::parse($startInput, self::TIMEZONE)->startOfDay();
                $parsedEnd = Carbon::parse($endInput, self::TIMEZONE)->startOfDay()->addDay();
            } catch (\Throwable) {
                // Unreadable dates fall back to the default window below.
            }

            if ($parsedStart !== null && $parsedEnd !== null && $parsedEnd->gt($parsedStart)) {
                $start = $parsedStart;
                $end = $parsedEnd;
                $period = 'custom';
            } else {
                [$start, $end] = [$today->copy()->subDays(29), $tomorrow->copy()];
                $period = '30d';
            }
        } else {
            $known = ['today', 'yesterday', '7d', '30d', '90d', 'month', 'last_month', 'ytd'];
            if (! in_array($period, $known, true)) {
                $period = '30d';
            }

            [$start, $end] = match ($period) {
                'today' => [$today->copy(), $tomorrow->copy()],
                'yesterday' => [$today->copy()->subDay(), $today->copy()],
                '7d' => [$today->copy()->subDays(6), $tomorrow->copy()],
                '90d' => [$today->copy()->subDays(89), $tomorrow->copy()],
                'month' => [$today->copy()->startOfMonth(), $today->copy()->startOfMonth()->addMonth()],
                'last_month' => [$today->copy()->subMonth()->startOfMonth(), $today->copy()->startOfMonth()],
                'ytd' => [$today->copy()->startOfYear(), $tomorrow->copy()],
                default => [$today->copy()->subDays(29), $tomorrow->copy()],
            };
        }

        // Never chart the future: an open-ended preset stops at tomorrow.
        if ($end->gt($tomorrow)) {
            $end = $tomorrow->copy();
        }
        if ($end->lte($start)) {
            $end = $start->copy()->addDay();
        }

        $days = (int) floor(($end->getTimestamp() - $start->getTimestamp()) / 86400);
        $granularity = $days <= self::DAILY_LIMIT_DAYS ? self::DAILY_GRANULARITY : self::WEEKLY_GRANULARITY;

        $compare = (string) ($filters['compare'] ?? 'previous');
        if (! in_array($compare, ['previous', 'year', 'none'], true)) {
            $compare = 'previous';
        }

        $categoryId = null;
        if (isset($filters['category_id']) && $filters['category_id'] !== '' && $filters['category_id'] !== null) {
            $categoryId = (int) $filters['category_id'] > 0 ? (int) $filters['category_id'] : null;
        }

        return [
            'period' => $period,
            'start' => $start,
            'end' => $end,
            'days' => $days,
            'granularity' => $granularity,
            'compare' => $compare,
            'category_id' => $categoryId,
        ];
    }

    /**
     * The window the deltas are measured against. "previous" is the
     * equal-length stretch that ended where this one starts; "year" is the
     * same dates twelve months earlier; "none" switches comparison off.
     *
     * @return array{0: Carbon|null, 1: Carbon|null}
     */
    private function previousWindow(Carbon $start, Carbon $end, int $days, string $compare): array
    {
        return match ($compare) {
            'year' => [$start->copy()->subYear(), $end->copy()->subYear()],
            'none' => [null, null],
            default => [$start->copy()->subDays($days), $start->copy()],
        };
    }

    /**
     * Orders in the window for one store. With a category the set narrows to
     * orders that actually contain a product from it, so every order-level
     * section tells the same story as the item-level ones.
     *
     * @return \Illuminate\Database\Query\Builder
     */
    private function ordersQuery(int $storeId, Carbon $from, Carbon $to, bool $excludeCancelled = true, ?int $categoryId = null)
    {
        $query = DB::table('orders')
            ->where('store_id', $storeId)
            ->where('created_at', '>=', $from)
            ->where('created_at', '<', $to);

        if ($excludeCancelled) {
            $query->where('status', '!=', 'cancelled');
        }

        if ($categoryId !== null) {
            $query->whereIn('id', $this->orderIdsContaining($storeId, $from, $to, $categoryId));
        }

        return $query;
    }

    /** @return array<int, int> */
    private function orderIdsContaining(int $storeId, Carbon $from, Carbon $to, int $categoryId): array
    {
        $ids = DB::table('order_items')
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->where('orders.store_id', $storeId)
            ->where('orders.created_at', '>=', $from)
            ->where('orders.created_at', '<', $to)
            ->where('products.category_id', $categoryId)
            ->distinct()
            ->pluck('order_id')
            ->all();

        return $ids === [] ? [0] : array_map('intval', $ids);
    }

    /**
     * Line items in the window, narrowed to one category when asked.
     *
     * @return \Illuminate\Database\Query\Builder
     */
    private function itemsQuery(int $storeId, Carbon $from, Carbon $to, ?int $categoryId = null)
    {
        $query = DB::table('order_items')
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->where('orders.store_id', $storeId)
            ->where('orders.status', '!=', 'cancelled')
            ->where('orders.created_at', '>=', $from)
            ->where('orders.created_at', '<', $to);

        if ($categoryId !== null) {
            $query->join('products', 'order_items.product_id', '=', 'products.id')
                ->where('products.category_id', $categoryId);
        }

        return $query;
    }

    /**
     * One point per bucket of the period (oldest first), zero-filled so the
     * chart has a continuous axis. Buckets are day-sized up to a month and
     * week-sized beyond it — the page never asks the shopper to choose.
     * `revenue_previous` overlays the equal-length comparison window on the
     * same positions, whichever comparison is selected.
     *
     * @return array<int, object>
     */
    private function timeseries(
        \Illuminate\Support\Collection $currentOrders,
        int $storeId,
        Carbon $start,
        Carbon $end,
        ?Carbon $prevStart,
        ?Carbon $prevEnd,
        ?int $categoryId,
        string $granularity,
    ): array {
        $step = $granularity === self::WEEKLY_GRANULARITY ? 7 : 1;
        $days = (int) floor(($end->getTimestamp() - $start->getTimestamp()) / 86400);
        $bucketCount = (int) ceil($days / $step);

        $buckets = [];
        for ($i = 0; $i < $bucketCount; $i++) {
            $date = $start->copy()->addDays($i * $step)->toDateString();
            $buckets[] = ['date' => $date, 'revenue' => 0.0, 'units' => 0, 'orders' => 0, 'revenue_previous' => 0.0];
        }
        if ($buckets === []) {
            return [];
        }

        // Units (and, under a category filter, revenue) are per line item.
        $unitsByOrder = [];
        $itemRevenueByOrder = [];
        foreach ($this->itemsQuery($storeId, $start, $end, $categoryId)
            ->where('orders.payment_status', 'paid')
            ->get(['order_items.order_id', 'order_items.quantity', 'order_items.total_price']) as $row) {
            $unitsByOrder[$row->order_id] = ($unitsByOrder[$row->order_id] ?? 0) + (int) $row->quantity;
            if ($categoryId !== null) {
                $itemRevenueByOrder[$row->order_id] = ($itemRevenueByOrder[$row->order_id] ?? 0.0) + (float) $row->total_price;
            }
        }

        foreach ($currentOrders as $order) {
            $index = $this->bucketIndex($start, $order->created_at, $step);
            if ($index === null || ! isset($buckets[$index])) {
                continue;
            }
            // Only paid orders contribute revenue; unpaid checkouts and
            // cash-on-delivery orders awaiting delivery don't count as received.
            if ($order->payment_status === 'paid') {
                $buckets[$index]['revenue'] += $categoryId === null
                    ? (float) $order->total
                    : ($itemRevenueByOrder[$order->id] ?? 0.0);
            }
            $buckets[$index]['orders']++;
            $buckets[$index]['units'] += $unitsByOrder[$order->id] ?? 0;
        }

        if ($prevStart !== null && $prevEnd !== null) {
            $previousQuery = DB::table('orders')
                ->where('store_id', $storeId)
                ->where('created_at', '>=', $prevStart)
                ->where('created_at', '<', $prevEnd)
                ->where('status', '!=', 'cancelled')
                ->where('payment_status', 'paid');

            if ($categoryId !== null) {
                $previousQuery->whereIn('id', $this->orderIdsContaining($storeId, $prevStart, $prevEnd, $categoryId));
            }

            $previousItemRevenue = [];
            if ($categoryId !== null) {
                foreach ($this->itemsQuery($storeId, $prevStart, $prevEnd, $categoryId)
                    ->where('orders.payment_status', 'paid')
                    ->get(['order_items.order_id', 'order_items.total_price']) as $row) {
                    $previousItemRevenue[$row->order_id] = ($previousItemRevenue[$row->order_id] ?? 0.0) + (float) $row->total_price;
                }
            }

            // Position within the comparison window, not the calendar date:
            // the ghost line lines up bucket-for-bucket whatever the window is.
            foreach ($previousQuery->get(['id', 'created_at', 'total']) as $order) {
                $offset = $this->dayOffset($prevStart, $order->created_at);
                $index = (int) floor($offset / $step);
                if ($index < 0 || $index >= count($buckets)) {
                    continue;
                }
                $buckets[$index]['revenue_previous'] += $categoryId === null
                    ? (float) $order->total
                    : ($previousItemRevenue[$order->id] ?? 0.0);
            }
        }

        return array_values(array_map(function (array $row) {
            $row['revenue'] = round($row['revenue'], 2);
            $row['revenue_previous'] = round($row['revenue_previous'], 2);

            return (object) $row;
        }, $buckets));
    }

    /** Bucket position of an order inside a window, or null when it falls outside. */
    private function bucketIndex(Carbon $start, $createdAt, int $step): ?int
    {
        $offset = $this->dayOffset($start, $createdAt);
        if ($offset < 0) {
            return null;
        }

        return (int) floor($offset / $step);
    }

    /** Whole South African days between the window start and a timestamp. */
    private function dayOffset(Carbon $start, $createdAt): int
    {
        $timestamp = Carbon::parse($createdAt)->timezone(self::TIMEZONE)->startOfDay()->getTimestamp();

        return (int) floor(($timestamp - $start->getTimestamp()) / 86400);
    }

    /**
     * Best-performing items by product revenue. Sizes of one garment share a
     * `variant_group`, so they are collapsed into a single style row — one tee
     * sold in five sizes must not fill the whole ranking. Share is the item's
     * slice of the ranked revenue (order totals also include fees/discounts,
     * so it is not the same denominator as the KPI revenue).
     *
     * @return array<int, object>
     */
    private function topProducts(int $storeId, Carbon $start, Carbon $end, ?int $categoryId, int $limit = 10): array
    {
        // Built from scratch rather than through itemsQuery(): the category
        // filter there already joins products, and a second join would alias
        // the same table twice.
        $query = DB::table('order_items')
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->where('orders.store_id', $storeId)
            ->where('orders.status', '!=', 'cancelled')
            ->where('orders.created_at', '>=', $start)
            ->where('orders.created_at', '<', $end)
            ->when($categoryId !== null, fn ($builder) => $builder->where('products.category_id', $categoryId))
            ->select(
                'products.id as product_id',
                'products.name',
                'products.variant_group',
                'products.variant_label',
                DB::raw('SUM(order_items.quantity) as units'),
                DB::raw('SUM(order_items.total_price) as revenue')
            )
            ->groupBy('products.id', 'products.name', 'products.variant_group', 'products.variant_label');

        $rows = $query->get();

        if ($rows->isEmpty()) {
            return [];
        }

        $styles = [];
        foreach ($rows as $row) {
            $key = $row->variant_group !== null && $row->variant_group !== ''
                ? 'g:'.$row->variant_group
                : 'p:'.$row->product_id;

            if (! isset($styles[$key])) {
                $styles[$key] = [
                    'product_id' => (int) $row->product_id,
                    'name' => $this->styleName($row->name, $row->variant_label),
                    'product_ids' => [],
                    'revenue' => 0.0,
                    'units' => 0,
                ];
            }

            $styles[$key]['product_ids'][] = (int) $row->product_id;
            $styles[$key]['revenue'] += (float) $row->revenue;
            $styles[$key]['units'] += (int) $row->units;
        }

        uasort($styles, fn (array $a, array $b) => $b['revenue'] <=> $a['revenue']);
        $styles = array_slice(array_values($styles), 0, $limit, true);

        // One order that bought two sizes of the same tee must count once, so
        // the order tally is recomputed over the surviving styles.
        $productIds = [];
        foreach ($styles as $style) {
            foreach ($style['product_ids'] as $id) {
                $productIds[$id] = $id;
            }
        }

        $ordersByProduct = [];
        foreach ($this->itemsQuery($storeId, $start, $end, $categoryId)
            ->whereIn('order_items.product_id', array_values($productIds))
            ->get(['order_items.order_id', 'order_items.product_id']) as $row) {
            $ordersByProduct[$row->product_id][(int) $row->order_id] = true;
        }

        $total = 0.0;
        foreach ($styles as $style) {
            $total += $style['revenue'];
        }

        return array_map(function (array $style) use ($ordersByProduct, $total) {
            $orders = [];
            foreach ($style['product_ids'] as $id) {
                $orders += $ordersByProduct[$id] ?? [];
            }

            return (object) [
                'id' => $style['product_id'],
                'name' => $style['name'],
                'revenue' => round($style['revenue'], 2),
                'units' => $style['units'],
                'orders' => count($orders),
                'share' => $total > 0 ? round($style['revenue'] / $total * 100, 1) : 0.0,
            ];
        }, $styles);
    }

    /**
     * "Nxiba Heritage Tee — Grey / S" → "Nxiba Heritage Tee". Groceries keep
     * their full name: their size lives in the unit, not a variant label.
     */
    private function styleName(string $name, ?string $variantLabel): string
    {
        $suffix = $variantLabel !== null && $variantLabel !== '' ? ' — '.$variantLabel : '';
        if ($suffix !== '' && str_ends_with($name, $suffix)) {
            return rtrim(substr($name, 0, -strlen($suffix)));
        }

        return $name;
    }

    /**
     * Category revenue share in the period, with percentage change against the
     * comparison window (null when comparison is off or the previous window
     * had nothing to compare with).
     *
     * @return array<int, object>
     */
    private function categoryShare(int $storeId, Carbon $start, Carbon $end, ?Carbon $prevStart, ?Carbon $prevEnd, ?int $categoryId): array
    {
        $current = $this->categoryRevenue($storeId, $start, $end, $categoryId);
        $previous = $prevStart !== null && $prevEnd !== null
            ? $this->categoryRevenue($storeId, $prevStart, $prevEnd, $categoryId)->keyBy('id')
            : collect();

        $total = (float) $current->sum('revenue');

        return $current->map(function ($row) use ($previous, $total) {
            $previousRevenue = (float) ($previous[$row->id]->revenue ?? 0);

            return (object) [
                'id' => $row->id,
                'name' => $row->name,
                'revenue' => round((float) $row->revenue, 2),
                'share' => $total > 0 ? round((float) $row->revenue / $total * 100, 1) : 0.0,
                'delta_pct' => $previous->isNotEmpty() && $previousRevenue > 0
                    ? round((((float) $row->revenue - $previousRevenue) / $previousRevenue) * 100, 1)
                    : null,
            ];
        })->values()->all();
    }

    private function categoryRevenue(int $storeId, Carbon $from, Carbon $to, ?int $categoryId = null): \Illuminate\Support\Collection
    {
        return DB::table('order_items')
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->join('categories', 'products.category_id', '=', 'categories.id')
            ->where('orders.store_id', $storeId)
            ->where('orders.status', '!=', 'cancelled')
            ->where('orders.created_at', '>=', $from)
            ->where('orders.created_at', '<', $to)
            ->when($categoryId !== null, fn ($query) => $query->where('categories.id', $categoryId))
            ->select('categories.id', 'categories.name', DB::raw('SUM(order_items.total_price) as revenue'))
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('revenue')
            ->get();
    }

    /**
     * What shoppers searched for in the period (most frequent first).
     * Zero-result history is not stored yet; the UI states that limitation
     * until search logs its result count.
     *
     * @return array<int, object>
     */
    private function searchTerms(Carbon $start, Carbon $end): array
    {
        return $this->searchQuery($start, $end, false);
    }

    /**
     * @return array<int, object>
     */
    private function searchZeroTerms(Carbon $start, Carbon $end): array
    {
        return $this->searchQuery($start, $end, true);
    }

    /**
     * Search volume is not tied to an order, so it stays store-wide even when
     * a category filter is on.
     *
     * @return array<int, object>
     */
    private function searchQuery(Carbon $start, Carbon $end, bool $zeroOnly): array
    {
        return DB::table('user_tracking_events')
            ->where('event_type', 'search')
            ->whereNotNull('search_query')
            ->where('created_at', '>=', $start)
            ->where('created_at', '<', $end)
            ->when($zeroOnly, fn ($query) => $query->where('result_count', 0))
            ->select('search_query as query', DB::raw('COUNT(*) as count'))
            ->groupBy('search_query')
            ->orderByDesc('count')
            ->limit(10)
            ->get()
            ->map(fn ($row) => (object) ['query' => $row->query, 'count' => (int) $row->count])
            ->all();
    }

    /**
     * Per-rider workload for the period. Distance is the real GPS trail
     * (`rider_locations`) summed per order, never a per-delivery estimate.
     *
     * @return array<int, object>
     */
    private function fleet(int $storeId, Carbon $start, Carbon $end, ?int $categoryId): array
    {
        return DB::table('riders')
            ->leftJoin('users', 'riders.user_id', '=', 'users.id')
            ->where('riders.store_id', $storeId)
            ->select('riders.id', 'riders.is_available', 'users.name')
            ->get()
            ->map(function ($rider) use ($storeId, $start, $end, $categoryId) {
                $orders = $this->ordersQuery($storeId, $start, $end, true, $categoryId)
                    ->where('rider_id', $rider->id)
                    ->where('status', 'delivered')
                    ->pluck('id');

                $distance = 0.0;
                foreach ($orders as $orderId) {
                    $points = DB::table('rider_locations')
                        ->where('order_id', $orderId)
                        ->orderBy('recorded_at')
                        ->get(['latitude', 'longitude']);

                    for ($i = 1; $i < $points->count(); $i++) {
                        $distance += GeoUtils::haversineDistance(
                            (float) $points[$i - 1]->latitude,
                            (float) $points[$i - 1]->longitude,
                            (float) $points[$i]->latitude,
                            (float) $points[$i]->longitude,
                        );
                    }
                }

                return (object) [
                    'rider_id' => $rider->id,
                    'name' => $rider->name ?: 'Rider #'.$rider->id,
                    'available' => (bool) $rider->is_available,
                    'deliveries' => $orders->count(),
                    'distance_km' => round($distance, 2),
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Pickup-to-door time against the promise (`orders.eta_seconds`).
     * Actual minutes = placed → customer confirmed. On-time is only judged
     * where a promise exists; orders without one are counted but not scored.
     */
    private function deliveryPromise(int $storeId, Carbon $start, Carbon $end, ?int $categoryId): object
    {
        $delivered = $this->ordersQuery($storeId, $start, $end, true, $categoryId)
            ->where('status', 'delivered')
            ->whereNotNull('customer_confirmed_at')
            ->get(['created_at', 'customer_confirmed_at', 'eta_seconds']);

        $minutes = $delivered
            ->map(fn ($order) => round((strtotime((string) $order->customer_confirmed_at) - strtotime((string) $order->created_at)) / 60, 1))
            ->filter(fn ($value) => $value >= 0)
            ->sort()
            ->values();

        $withPromise = $delivered->filter(fn ($order) => $order->eta_seconds !== null);
        $onTime = $withPromise->filter(fn ($order) => (
            (strtotime((string) $order->customer_confirmed_at) - strtotime((string) $order->created_at)) / 60
        ) <= ((int) $order->eta_seconds / 60))->count();

        return (object) [
            'delivered_count' => $minutes->count(),
            'avg_minutes' => $minutes->isNotEmpty() ? round((float) $minutes->average(), 1) : null,
            'p50_minutes' => $this->percentile($minutes, 50),
            'p90_minutes' => $this->percentile($minutes, 90),
            'on_time_pct' => $withPromise->isNotEmpty() ? round($onTime / $withPromise->count() * 100, 1) : null,
            'late_orders' => $withPromise->count() - $onTime,
        ];
    }

    /** Nearest-rank percentile over an ascending list. */
    private function percentile(\Illuminate\Support\Collection $sorted, int $p): ?float
    {
        if ($sorted->isEmpty()) {
            return null;
        }

        $rank = (int) ceil($p / 100 * $sorted->count()) - 1;

        return round((float) $sorted[max(0, min($rank, $sorted->count() - 1))], 1);
    }

    /**
     * Cancelled orders in the period: count, share of all orders, revenue
     * lost, and why. Reasons come from the order activity log metadata written
     * by the state machine (customer cancel, dispatch failures, ...).
     */
    private function cancellations(int $storeId, Carbon $start, Carbon $end, ?int $categoryId): object
    {
        $scope = $this->ordersQuery($storeId, $start, $end, false, $categoryId);

        $cancelled = (clone $scope)->where('status', 'cancelled')->get();
        // Lost revenue only counts cancelled orders that were actually paid;
        // an unpaid checkout that is cancelled never produced revenue to lose.
        $paidCancelled = $cancelled->where('payment_status', 'paid');
        $all = (clone $scope)->count();

        $reasons = DB::table('order_activity_logs')
            ->join('orders', 'order_activity_logs.order_id', '=', 'orders.id')
            ->where('orders.store_id', $storeId)
            ->where('orders.created_at', '>=', $start)
            ->where('orders.created_at', '<', $end)
            ->where('orders.status', 'cancelled')
            ->where('order_activity_logs.new_status', 'cancelled')
            ->when($categoryId !== null, fn ($query) => $query->whereIn('orders.id', $this->orderIdsContaining($storeId, $start, $end, $categoryId)))
            ->select('order_activity_logs.order_id', 'order_activity_logs.metadata', 'orders.total', 'orders.payment_status')
            ->get()
            ->map(function ($row) {
                $metadata = json_decode((string) $row->metadata, true);
                $reason = is_array($metadata) && is_string($metadata['reason'] ?? null)
                    ? $metadata['reason']
                    : 'Unspecified';

                return [
                    'reason' => $reason,
                    'total' => $row->payment_status === 'paid' ? (float) $row->total : 0.0,
                ];
            })
            ->groupBy('reason')
            ->map(fn ($group, $reason) => (object) [
                'reason' => $reason,
                'count' => $group->count(),
                'lost_revenue' => round((float) $group->sum('total'), 2),
            ])
            ->sortByDesc('count')
            ->values();

        return (object) [
            'count' => $cancelled->count(),
            'rate_pct' => $all > 0 ? round($cancelled->count() / $all * 100, 1) : 0.0,
            'lost_revenue' => round((float) $paidCancelled->sum('total'), 2),
            'reasons' => $reasons,
        ];
    }

    /**
     * Share of orders by fulfilment, payment and customer type. A customer is
     * "new" when this period contains their first-ever order; "returning"
     * when they had ordered before it.
     */
    private function orderMix(\Illuminate\Support\Collection $orders, Carbon $start): object
    {
        $customerIds = $orders->pluck('customer_id')->unique()->values();

        $returning = $customerIds->filter(fn ($id) => DB::table('orders')
            ->where('customer_id', $id)
            ->where('created_at', '<', $start)
            ->exists())->count();

        $fulfilment = ['delivery' => 0, 'pickup' => 0];
        $payment = ['card' => 0, 'ozow' => 0, 'payfast' => 0, 'cash' => 0];
        foreach ($orders as $order) {
            $method = $order->fulfilment_method ?? 'delivery';
            $fulfilment[$method === 'pickup' ? 'pickup' : 'delivery']++;

            // Payment mix reflects completed payments only. An unpaid online
            // checkout is not a completed card/ozow/payfast payment, and an
            // unpaid cash-on-delivery order is not a completed cash payment
            // until the customer confirms delivery.
            if ($order->payment_status !== 'paid') {
                continue;
            }

            $pay = in_array($order->payment_method, ['card', 'ozow', 'payfast'], true)
                ? $order->payment_method
                : 'cash';
            $payment[$pay]++;
        }

        return (object) [
            'fulfilment' => (object) $fulfilment,
            'payment' => (object) $payment,
            'customer' => (object) [
                'new' => $customerIds->count() - $returning,
                'returning' => $returning,
            ],
        ];
    }

    public function getSalesData(int $storeId, string $period = '30d'): object
    {
        $days = $this->parsePeriod($period);
        $startDate = Carbon::now()->subDays($days);

        $orders = DB::table('orders')
            ->where('store_id', $storeId)
            ->where('created_at', '>=', $startDate)
            ->where('status', '!=', 'cancelled')
            ->get();

        $totalRevenue = (float) $orders->sum('total');
        $totalOrders = $orders->count();
        $avgOrderValue = $totalOrders > 0 ? round($totalRevenue / $totalOrders, 2) : 0;

        $revenueByDate = $orders
            ->groupBy(fn ($o) => Carbon::parse($o->created_at)->format('Y-m-d'))
            ->map(fn ($group, $date) => [
                'date' => $date,
                'revenue' => round((float) $group->sum('total'), 2),
                'orders' => $group->count(),
            ])
            ->values()
            ->sortBy('date')
            ->values();

        $ordersByHour = collect(range(0, 23))
            ->map(fn ($hour) => [
                'hour' => $hour,
                'count' => $orders->filter(fn ($o) => Carbon::parse($o->created_at)->hour === $hour)->count(),
            ])
            ->values();

        return (object) [
            'revenue_over_time' => $revenueByDate,
            'orders_by_hour' => $ordersByHour,
            'total_revenue' => $totalRevenue,
            'total_orders' => $totalOrders,
            'avg_order_value' => $avgOrderValue,
        ];
    }

    public function getProductsData(int $storeId, int $limit = 10): object
    {
        $topProducts = DB::table('order_items')
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->where('orders.store_id', $storeId)
            ->where('orders.created_at', '>=', Carbon::now()->subDays(30))
            ->select(
                'products.id',
                'products.name',
                DB::raw('COUNT(DISTINCT orders.id) as order_count'),
                DB::raw('SUM(order_items.quantity) as total_quantity'),
                DB::raw('SUM(order_items.quantity * order_items.unit_price) as total_revenue')
            )
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('total_revenue')
            ->limit($limit)
            ->get();

        $searchQueries = DB::table('user_tracking_events')
            ->where('event_type', 'search')
            ->whereNotNull('search_query')
            ->where('created_at', '>=', Carbon::now()->subDays(30))
            ->select(
                'search_query as query',
                DB::raw('COUNT(*) as count')
            )
            ->groupBy('search_query')
            ->orderByDesc('count')
            ->limit(10)
            ->get();

        return (object) [
            'top_products' => $topProducts,
            'search_queries' => $searchQueries,
        ];
    }

    public function getRidersData(int $storeId, string $period = '30d'): object
    {
        $days = $this->parsePeriod($period);
        $startDate = Carbon::now()->subDays($days);

        $riders = DB::table('riders')
            ->leftJoin('users', 'riders.user_id', '=', 'users.id')
            ->select('riders.*', 'users.name as user_name')
            ->where('riders.store_id', $storeId)
            ->get();

        $riderUtilization = $riders->map(function ($rider) use ($startDate, $storeId) {
            $deliveries = DB::table('orders')
                ->where('rider_id', $rider->id)
                ->where('store_id', $storeId)
                ->where('status', 'delivered')
                ->where('created_at', '>=', $startDate)
                ->count();

            $deliveryTimes = DB::table('orders')
                ->where('rider_id', $rider->id)
                ->where('store_id', $storeId)
                ->where('status', 'delivered')
                ->where('created_at', '>=', $startDate)
                ->whereNotNull('customer_confirmed_at')
                ->select('created_at', 'customer_confirmed_at')
                ->get();

            $avgMinutes = $deliveryTimes->isEmpty()
                ? null
                : $deliveryTimes->map(function ($row) {
                    $start = strtotime((string) $row->created_at);
                    $end = strtotime((string) $row->customer_confirmed_at);

                    return ($end - $start) / 60;
                })->average();

            return (object) [
                'rider_id' => $rider->id,
                'name' => ! empty($rider->user_name) ? $rider->user_name : 'Rider #'.$rider->id,
                'delivery_count' => $deliveries,
                'avg_delivery_time' => $avgMinutes !== null ? round($avgMinutes, 1) : null,
                'total_distance' => round($deliveries * 5.2, 1),
                'is_available' => $rider->is_available,
            ];
        });

        $activeRiders = $riders->where('is_available', true)->count();
        $totalDeliveries = $riderUtilization->sum('delivery_count');
        $avgUtilization = $riders->count() > 0
            ? round($totalDeliveries / max($riders->count(), 1), 1)
            : 0;

        return (object) [
            'rider_utilization' => $riderUtilization,
            'fleet_summary' => (object) [
                'active_riders' => $activeRiders,
                'total_riders' => $riders->count(),
                'avg_utilization_rate' => $avgUtilization,
            ],
        ];
    }

    private function parsePeriod(string $period): int
    {
        return match ($period) {
            '7d' => 7,
            '30d' => 30,
            '90d' => 90,
            default => 30,
        };
    }
}
