<?php

namespace App\Services;

use App\Models\Store;
use Illuminate\Support\Facades\DB;

class DispatchSuggestionService
{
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

        if ($customerLat === null || $customerLng === null) {
            return (object) [
                'order' => $this->mapOrder($order),
                'nearest_rider' => null,
                'alternative_riders' => [],
            ];
        }

        $store = Store::find($order->store_id);
        if (! $store || $store->latitude === null || $store->longitude === null) {
            return (object) [
                'order' => $this->mapOrder($order),
                'nearest_rider' => null,
                'alternative_riders' => [],
            ];
        }

        $deliveryDistance = GeoUtils::haversineDistance(
            (float) $store->latitude, (float) $store->longitude,
            (float) $customerLat, (float) $customerLng
        );

        // Show only candidates with a usable GPS fix. Automatic dispatch can
        // still use the fair fallback when no rider has a fresh location.
        $riders = app(DispatchPolicy::class)->rankedRiders($store, $deliveryDistance)
            ->filter(fn (array $entry) => $entry['distance_km'] !== null)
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

    private function mapRider(array $entry): object
    {
        $rider = $entry['rider'];
        $location = $rider->latestLocation;

        return (object) [
            'id' => $rider->id,
            'name' => $rider->user?->name ?? 'Rider #'.$rider->id,
            'distance_meters' => (int) round($entry['distance_km'] * 1000),
            'eta_seconds' => $entry['eta_seconds'],
            'latitude' => (float) $location->latitude,
            'longitude' => (float) $location->longitude,
            'last_seen_at' => $location->recorded_at?->toISOString(),
        ];
    }
}
