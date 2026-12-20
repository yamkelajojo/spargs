<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Store;
use Illuminate\Support\Facades\DB;

class DispatchSuggestionService
{
    /**
     * Average motorbike delivery speed in metres per second (~30 km/h),
     * shared with EtaCalculationService via config so both ETA surfaces
     * stay consistent.
     */
    private const AVG_SPEED_MPS = 8.33;

    /**
     * A phone that stopped reporting is not "nearby": pings older than this
     * are ignored so a stale location cannot win a dispatch suggestion.
     */
    private const LOCATION_FRESHNESS_MINUTES = 15;

    public function getSuggestion(int $orderId, ?Store $contextStore = null): ?object
    {
        $order = DB::table('orders')
            ->where('id', $orderId)
            ->first();

        if (! $order) {
            return null;
        }

        // Store scoping: operators may only see suggestions for their own
        // store's orders (prevents cross-store data leakage).
        if ($contextStore !== null && (int) $order->store_id !== (int) $contextStore->id) {
            return null;
        }

        $customerLat = $order->delivery_latitude;
        $customerLng = $order->delivery_longitude;

        if (! $customerLat || ! $customerLng) {
            return (object) [
                'order' => $this->mapOrder($order),
                'nearest_rider' => null,
                'alternative_riders' => [],
            ];
        }

        $riders = DB::table('riders')
            ->leftJoin('users', 'riders.user_id', '=', 'users.id')
            ->join('rider_locations', 'rider_locations.rider_id', '=', 'riders.id')
            ->select(
                'riders.id',
                'riders.max_radius_km',
                'users.name as user_name',
                'rider_locations.latitude as latitude',
                'rider_locations.longitude as longitude',
                'rider_locations.recorded_at as last_seen_at',
            )
            ->where('riders.is_available', true)
            ->whereNull('riders.suspended_at')
            ->whereNotNull('riders.approved_at')
            ->where('riders.store_id', $order->store_id)
            // Only each rider's latest ping counts, and only if it is fresh.
            ->whereRaw(
                'rider_locations.id = (SELECT rl.id FROM rider_locations rl WHERE rl.rider_id = riders.id ORDER BY rl.recorded_at DESC, rl.id DESC LIMIT 1)'
            )
            ->where('rider_locations.recorded_at', '>=', now()->subMinutes(self::LOCATION_FRESHNESS_MINUTES))
            ->get()
            ->map(function ($rider) use ($customerLat, $customerLng) {
                $distance = GeoUtils::haversineDistance(
                    $rider->latitude, $rider->longitude,
                    $customerLat, $customerLng
                ) * 1000;
                $rider->distance_meters = $distance;
                $rider->eta_seconds = max(60, (int) ceil($distance / self::AVG_SPEED_MPS));

                return $rider;
            })
            ->filter(fn ($rider) => $rider->distance_meters <= ($rider->max_radius_km * 1000))
            ->sortBy('distance_meters')
            ->values();

        $nearest = $riders->first();
        $alternatives = $riders->slice(1, 3)->all();

        return (object) [
            'order' => $this->mapOrder($order),
            'nearest_rider' => $nearest ? $this->mapRider($nearest) : null,
            'alternative_riders' => array_map(fn ($r) => $this->mapRider($r), $alternatives),
        ];
    }

    private function mapOrder($order): object
    {
        return (object) [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'status' => $order->status,
            'total' => $order->total,
            'delivery_address' => $order->delivery_address,
            'delivery_latitude' => $order->delivery_latitude,
            'delivery_longitude' => $order->delivery_longitude,
        ];
    }

    private function mapRider($rider): object
    {
        return (object) [
            'id' => $rider->id,
            'name' => ! empty($rider->user_name) ? $rider->user_name : 'Rider #'.$rider->id,
            'distance_meters' => (int) $rider->distance_meters,
            'eta_seconds' => $rider->eta_seconds,
            'latitude' => $rider->latitude,
            'longitude' => $rider->longitude,
            'last_seen_at' => $rider->last_seen_at ?? null,
        ];
    }
}
