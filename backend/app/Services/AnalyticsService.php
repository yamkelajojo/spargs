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

    public function getOverview(int $storeId, string $period = '30d'): object
    {
        $days = $this->parsePeriod($period);
        $start = Carbon::now(self::TIMEZONE)->subDays($days);

        $orders = DB::table('orders')
            ->where('store_id', $storeId)
            ->where('created_at', '>=', $start)
            ->where('status', '!=', 'cancelled')
            ->get();

        $units = (int) DB::table('order_items')
            ->whereIn('order_id', $orders->pluck('id')->all() ?: [0])
            ->sum('quantity');

        $previousOrders = DB::table('orders')
            ->where('store_id', $storeId)
            ->where('created_at', '>=', $start->copy()->subDays($days))
            ->where('created_at', '<', $start)
            ->where('status', '!=', 'cancelled')
            ->get();

        $revenue = round((float) $orders->sum('total'), 2);
        $previousRevenue = round((float) $previousOrders->sum('total'), 2);

        return (object) [
            'kpis' => (object) [
                'revenue' => $revenue,
                'revenue_previous' => $previousRevenue,
                // null means "no previous revenue to compare with" (the UI
                // shows a neutral state instead of a misleading +100%).
                'revenue_delta_pct' => $previousRevenue > 0
                    ? round((($revenue - $previousRevenue) / $previousRevenue) * 100, 1)
                    : null,
                'orders' => $orders->count(),
                'units' => $units,
            ],
            'order_mix' => $this->orderMix($orders, $start),
            'cancellations' => $this->cancellations($storeId, $start),
            'delivery' => $this->deliveryPromise($storeId, $start),
            'fleet' => $this->fleet($storeId, $start),
            'search' => $this->searchTerms($start),
            'search_zero' => $this->searchZeroTerms($start),
            'top_products' => $this->topProducts($orders->pluck('id')->all()),
            'categories' => $this->categoryShare($storeId, $start, $start->copy()->subDays($days)),
            'timeseries' => $this->timeseries($orders, $storeId, $start, $days),
        ];
    }

    /**
     * One entry per day of the period (oldest first), zero-filled so the chart
     * has a continuous axis. `revenue_previous` overlays the equal-length
     * previous period on the same timeline (offset by the period length).
     */
    private function timeseries(\Illuminate\Support\Collection $currentOrders, int $storeId, Carbon $start, int $days): array
    {
        $unitsByOrder = DB::table('order_items')
            ->whereIn('order_id', $currentOrders->pluck('id')->all() ?: [0])
            ->select('order_id', DB::raw('SUM(quantity) as units'))
            ->groupBy('order_id')
            ->pluck('units', 'order_id');

        $previousOrders = DB::table('orders')
            ->where('store_id', $storeId)
            ->where('created_at', '>=', $start->copy()->subDays($days))
            ->where('created_at', '<', $start)
            ->where('status', '!=', 'cancelled')
            ->get(['created_at', 'total']);

        $byDay = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $date = Carbon::now(self::TIMEZONE)->subDays($i)->toDateString();
            $byDay[$date] = ['date' => $date, 'revenue' => 0.0, 'units' => 0, 'orders' => 0, 'revenue_previous' => 0.0];
        }

        foreach ($currentOrders as $order) {
            $date = Carbon::parse($order->created_at)->timezone(self::TIMEZONE)->toDateString();
            if (! isset($byDay[$date])) {
                continue;
            }
            $byDay[$date]['revenue'] += (float) $order->total;
            $byDay[$date]['orders']++;
            $byDay[$date]['units'] += (int) ($unitsByOrder[$order->id] ?? 0);
        }

        foreach ($previousOrders as $order) {
            $date = Carbon::parse($order->created_at)->timezone(self::TIMEZONE)->addDays($days)->toDateString();
            if (isset($byDay[$date])) {
                $byDay[$date]['revenue_previous'] += (float) $order->total;
            }
        }

        return array_values(array_map(function (array $row) {
            $row['revenue'] = round($row['revenue'], 2);
            $row['revenue_previous'] = round($row['revenue_previous'], 2);

            return (object) $row;
        }, $byDay));
    }

    /**
     * Best-performing items by product revenue. Share is the item's slice of
     * the ranked product revenue (order totals also include fees/discounts,
     * so it is not the same denominator as the KPI revenue).
     */
    private function topProducts(array $orderIds, int $limit = 10): array
    {
        if ($orderIds === []) {
            return [];
        }

        $rows = DB::table('order_items')
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->whereIn('order_items.order_id', $orderIds)
            ->select(
                'products.id',
                'products.name',
                DB::raw('SUM(order_items.quantity) as units'),
                DB::raw('SUM(order_items.total_price) as revenue'),
                DB::raw('COUNT(DISTINCT order_items.order_id) as orders')
            )
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('revenue')
            ->limit($limit)
            ->get();

        $total = (float) $rows->sum('revenue');

        return $rows->map(fn ($row) => (object) [
            'id' => $row->id,
            'name' => $row->name,
            'revenue' => round((float) $row->revenue, 2),
            'units' => (int) $row->units,
            'orders' => (int) $row->orders,
            'share' => $total > 0 ? round((float) $row->revenue / $total * 100, 1) : 0.0,
        ])->all();
    }

    /**
     * Category revenue share in the period, with percentage change against
     * the equal-length previous period.
     */
    private function categoryShare(int $storeId, Carbon $start, Carbon $previousStart): array
    {
        $current = $this->categoryRevenue($storeId, $start, null);
        $previous = $this->categoryRevenue($storeId, $previousStart, $start)->keyBy('id');

        $total = (float) $current->sum('revenue');

        return $current->map(function ($row) use ($previous, $total) {
            $previousRevenue = (float) ($previous[$row->id]->revenue ?? 0);

            return (object) [
                'id' => $row->id,
                'name' => $row->name,
                'revenue' => round((float) $row->revenue, 2),
                'share' => $total > 0 ? round((float) $row->revenue / $total * 100, 1) : 0.0,
                'delta_pct' => $previousRevenue > 0
                    ? round((((float) $row->revenue - $previousRevenue) / $previousRevenue) * 100, 1)
                    : null,
            ];
        })->values()->all();
    }

    private function categoryRevenue(int $storeId, Carbon $from, ?Carbon $to): \Illuminate\Support\Collection
    {
        return DB::table('order_items')
            ->join('orders', 'order_items.order_id', '=', 'orders.id')
            ->join('products', 'order_items.product_id', '=', 'products.id')
            ->join('categories', 'products.category_id', '=', 'categories.id')
            ->where('orders.store_id', $storeId)
            ->where('orders.status', '!=', 'cancelled')
            ->where('orders.created_at', '>=', $from)
            ->when($to, fn ($query) => $query->where('orders.created_at', '<', $to))
            ->select('categories.id', 'categories.name', DB::raw('SUM(order_items.total_price) as revenue'))
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('revenue')
            ->get();
    }

    /**
     * What shoppers searched for in the period (most frequent first).
     * Zero-result history is not stored yet; the UI states that limitation
     * until search logs its result count.
     */
    private function searchTerms(Carbon $start): array
    {
        return DB::table('user_tracking_events')
            ->where('event_type', 'search')
            ->whereNotNull('search_query')
            ->where('created_at', '>=', $start)
            ->select('search_query as query', DB::raw('COUNT(*) as count'))
            ->groupBy('search_query')
            ->orderByDesc('count')
            ->limit(10)
            ->get()
            ->map(fn ($row) => (object) ['query' => $row->query, 'count' => (int) $row->count])
            ->all();
    }

    /**
     * Searches that returned no products: catalogue gaps, misspellings or
     * merchandising opportunities. Older rows have no result_count and are
     * honestly excluded rather than guessed at.
     */
    private function searchZeroTerms(Carbon $start): array
    {
        return DB::table('user_tracking_events')
            ->where('event_type', 'search')
            ->where('result_count', 0)
            ->whereNotNull('search_query')
            ->where('created_at', '>=', $start)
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
     */
    private function fleet(int $storeId, Carbon $start): array
    {
        return DB::table('riders')
            ->leftJoin('users', 'riders.user_id', '=', 'users.id')
            ->where('riders.store_id', $storeId)
            ->select('riders.id', 'riders.is_available', 'users.name')
            ->get()
            ->map(function ($rider) use ($storeId, $start) {
                $orders = DB::table('orders')
                    ->where('rider_id', $rider->id)
                    ->where('store_id', $storeId)
                    ->where('created_at', '>=', $start)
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
    private function deliveryPromise(int $storeId, Carbon $start): object
    {
        $delivered = DB::table('orders')
            ->where('store_id', $storeId)
            ->where('created_at', '>=', $start)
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
    private function cancellations(int $storeId, Carbon $start): object
    {
        $cancelled = DB::table('orders')
            ->where('store_id', $storeId)
            ->where('created_at', '>=', $start)
            ->where('status', 'cancelled')
            ->get();

        $all = DB::table('orders')
            ->where('store_id', $storeId)
            ->where('created_at', '>=', $start)
            ->count();

        $reasons = DB::table('order_activity_logs')
            ->join('orders', 'order_activity_logs.order_id', '=', 'orders.id')
            ->where('orders.store_id', $storeId)
            ->where('orders.created_at', '>=', $start)
            ->where('orders.status', 'cancelled')
            ->where('order_activity_logs.new_status', 'cancelled')
            ->select('order_activity_logs.order_id', 'order_activity_logs.metadata', 'orders.total')
            ->get()
            ->map(function ($row) {
                $metadata = json_decode((string) $row->metadata, true);
                $reason = is_array($metadata) && is_string($metadata['reason'] ?? null)
                    ? $metadata['reason']
                    : 'Unspecified';

                return ['reason' => $reason, 'total' => (float) $row->total];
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
            'lost_revenue' => round((float) $cancelled->sum('total'), 2),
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
        $payment = ['card' => 0, 'cash' => 0];
        foreach ($orders as $order) {
            $method = $order->fulfilment_method ?? 'delivery';
            $fulfilment[$method === 'pickup' ? 'pickup' : 'delivery']++;

            $pay = ($order->payment_method ?? 'cash_on_delivery') === 'card' ? 'card' : 'cash';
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
