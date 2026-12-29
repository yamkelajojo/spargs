<?php

namespace App\Services;

use App\Models\Order;
use App\Models\RiderLocation;
use App\Models\Rider;
use App\Models\Store;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;

class MapLayersService
{
    /** How many GPS pings make up a rider trail. */
    private const TRAIL_POINTS = 40;

    /** Road geometry is reused this long: the rider has to move before it changes. */
    private const ROUTE_CACHE_SECONDS = 120;

    public function __construct(
        private RoutingService $routing,
    ) {}

    /**
     * Get all map layer data for a store.
     *
     * @return array{traffic: array, routes: array, demand: array, riders: array}
     */
    public function getLayers(Store $store): array
    {
        return [
            'traffic' => $this->getTraffic($store),
            'routes' => $this->getActiveRoutes($store),
            'demand' => $this->getDemand($store),
            'riders' => $this->getRiderLocations($store),
        ];
    }

    /** Latest positions for available riders and riders currently delivering. */
    private function getRiderLocations(Store $store): array
    {
        return Rider::query()
            ->where('store_id', $store->id)
            ->whereNotNull('approved_at')
            ->whereNull('suspended_at')
            ->whereHas('user', fn ($query) => $query->where('is_active', true))
            ->where(function ($query) {
                $query->where('is_available', true)
                    ->orWhereHas('orders', fn ($orders) => $orders->where('status', 'out_for_delivery'));
            })
            ->with(['user:id,name', 'latestLocation'])
            ->get()
            ->filter(fn (Rider $rider) => $rider->latestLocation !== null)
            ->map(function (Rider $rider) {
                $location = $rider->latestLocation;
                return [
                    'rider_id' => (int) $rider->id,
                    'name' => $rider->user?->name ?? 'Rider',
                    'is_available' => (bool) $rider->is_available,
                    'latitude' => (float) $location->latitude,
                    'longitude' => (float) $location->longitude,
                    'recorded_at' => $location->recorded_at->toIso8601String(),
                    'is_stale' => $location->recorded_at->lt(Carbon::now()->subSeconds(90)),
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Traffic: order density from the last 24h, grid-clustered.
     */
    private function getTraffic(Store $store): array
    {
        $points = Order::where('store_id', $store->id)
            ->whereNotNull('delivery_latitude')
            ->whereNotNull('delivery_longitude')
            ->where('created_at', '>=', Carbon::now()->subDay())
            ->select('delivery_latitude', 'delivery_longitude')
            ->get()
            ->map(fn ($o) => [(float) $o->delivery_latitude, (float) $o->delivery_longitude])
            ->toArray();

        return $this->clusterPoints($points, precision: 2);
    }

    /**
     * Routes: one path per active delivery, following the road network.
     *
     * The path is the road route from the rider's latest ping to the order's
     * delivery address (same Valhalla/OSRM routing the mobile app uses),
     * cached briefly so the 15s poll does not hammer the router. When the
     * router returns no geometry the rider's recorded GPS trail is used
     * instead - it is still a path along the roads they actually drove, never
     * a straight line between two points.
     */
    private function getActiveRoutes(Store $store): array
    {
        $activeOrders = Order::where('store_id', $store->id)
            ->where('status', 'out_for_delivery')
            ->whereNotNull('rider_id')
            ->whereNotNull('delivery_latitude')
            ->whereNotNull('delivery_longitude')
            ->get(['id', 'rider_id', 'delivery_latitude', 'delivery_longitude']);

        if ($activeOrders->isEmpty()) {
            return [];
        }

        // Road lookups are the expensive part of this poll: cap the misses a
        // single request may compute (the rest fall back to the GPS trail this
        // time and get routed on a later poll).
        $routeBudget = 4;

        return $activeOrders
            ->map(function (Order $order) use (&$routeBudget) {
                $loc = RiderLocation::where('rider_id', $order->rider_id)
                    ->orderByDesc('recorded_at')
                    ->first(['latitude', 'longitude']);

                if (! $loc) {
                    return null;
                }

                $destLat = (float) $order->delivery_latitude;
                $destLng = (float) $order->delivery_longitude;

                $routeKey = sprintf('ops:route:%d:%d:%.3f:%.3f', $order->rider_id, $order->id, (float) $loc->latitude, (float) $loc->longitude);
                $road = Cache::get($routeKey);

                if ($road === null && $routeBudget > 0) {
                    $routeBudget--;
                    $road = Cache::remember(
                        $routeKey,
                        self::ROUTE_CACHE_SECONDS,
                        function () use ($loc, $destLat, $destLng) {
                            $result = $this->routing->calculateRoute(
                                (float) $loc->latitude,
                                (float) $loc->longitude,
                                $destLat,
                                $destLng,
                            );

                            if (! $result->geometry) {
                                return null;
                            }

                            return [
                                'points' => $this->decodePolyline($result->geometry, $result->geometryPrecision),
                                'source' => $result->source,
                            ];
                        }
                    );
                }

                if ($road === null) {
                    $trail = RiderLocation::where('rider_id', $order->rider_id)
                        ->orderByDesc('recorded_at')
                        ->limit(self::TRAIL_POINTS)
                        ->get(['latitude', 'longitude'])
                        ->reverse()
                        ->map(fn ($ping) => [(float) $ping->latitude, (float) $ping->longitude])
                        ->values()
                        ->all();

                    if (count($trail) < 2) {
                        return null;
                    }

                    $road = ['points' => $trail, 'source' => 'trail'];
                }

                return [
                    'rider_id' => (int) $order->rider_id,
                    'order_id' => (int) $order->id,
                    'rider' => ['lat' => (float) $loc->latitude, 'lng' => (float) $loc->longitude],
                    'points' => $road['points'],
                    'source' => $road['source'],
                ];
            })
            ->filter()
            ->values()
            ->toArray();
    }

    /**
     * Decode an encoded polyline (Google algorithm) into [lat, lng] pairs.
     * OSRM shapes use precision 5, Valhalla shapes precision 6.
     */
    private function decodePolyline(string $encoded, int $precision = 5): array
    {
        $points = [];
        $index = 0;
        $lat = 0;
        $lng = 0;
        $factor = 10 ** $precision;
        $length = strlen($encoded);

        while ($index < $length) {
            $shift = 0;
            $result = 0;
            do {
                $byte = ord($encoded[$index++]) - 63;
                $result |= ($byte & 0x1f) << $shift;
                $shift += 5;
            } while ($byte >= 0x20);
            $lat += ($result & 1) ? ~($result >> 1) : ($result >> 1);

            $shift = 0;
            $result = 0;
            do {
                $byte = ord($encoded[$index++]) - 63;
                $result |= ($byte & 0x1f) << $shift;
                $shift += 5;
            } while ($byte >= 0x20);
            $lng += ($result & 1) ? ~($result >> 1) : ($result >> 1);

            $points[] = [round($lat / $factor, 6), round($lng / $factor, 6)];
        }

        return $points;
    }

    /**
     * Demand: order density from the last 7 days.
     */
    private function getDemand(Store $store): array
    {
        $points = Order::where('store_id', $store->id)
            ->whereNotNull('delivery_latitude')
            ->whereNotNull('delivery_longitude')
            ->where('created_at', '>=', Carbon::now()->subDays(7))
            ->select('delivery_latitude', 'delivery_longitude')
            ->get()
            ->map(fn ($o) => [(float) $o->delivery_latitude, (float) $o->delivery_longitude])
            ->toArray();

        return $this->clusterPoints($points, precision: 3);
    }

    /**
     * Cluster lat/lng points by grid cell. Returns [{lat, lng, count}].
     */
    public function clusterPoints(array $points, int $precision = 2): array
    {
        $grid = [];
        foreach ($points as [$lat, $lng]) {
            $key = round($lat, $precision).','.round($lng, $precision);
            if (! isset($grid[$key])) {
                $grid[$key] = ['lat' => 0.0, 'lng' => 0.0, 'count' => 0];
            }
            $grid[$key]['lat'] += $lat;
            $grid[$key]['lng'] += $lng;
            $grid[$key]['count']++;
        }

        return array_values(array_map(fn ($cell) => [
            'lat' => $cell['lat'] / $cell['count'],
            'lng' => $cell['lng'] / $cell['count'],
            'count' => $cell['count'],
        ], $grid));
    }
}
