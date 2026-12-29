<?php

namespace App\Services;

use App\Enums\EventType;
use App\Enums\OrderStatus;
use App\Models\OrderActivityLog;
use App\Models\Rider;
use App\Models\Store;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Config;

class DispatchPolicy
{
    public function eligibleStores(float $customerLat, float $customerLng): Collection
    {
        return Store::where('is_active', true)
            ->get()
            ->map(fn (Store $store) => [
                'store' => $store,
                'distance_km' => GeoUtils::haversineDistance(
                    $customerLat, $customerLng,
                    (float) $store->latitude, (float) $store->longitude
                ),
            ])
            ->filter(fn (array $sd) => $sd['distance_km'] <= (float) $sd['store']->delivery_radius_km)
            ->sortBy('distance_km')
            ->values();
    }

    public function eligibleRider(Store $store, float $distance): ?Rider
    {
        return $this->rankedRiders($store, $distance)->first()['rider'] ?? null;
    }

    /** Ranked candidates with estimated travel to the pickup store. */
    public function rankedRiders(Store $store, float $distance): Collection
    {
        $maxConcurrent = (int) Config::get('dispatch.max_concurrent_orders_per_rider', 1);

        $riders = Rider::where('store_id', $store->id)
            ->where('is_available', true)
            ->where('max_radius_km', '>=', $distance)
            ->whereNull('suspended_at')
            // Unapproved riders are pending a store's approval: never dispatch to them.
            ->whereNotNull('approved_at')
            // A deactivated rider account cannot call any rider endpoint
            // (EnsureUserIsActive 403s) — never hand orders to one.
            ->whereHas('user', fn ($q) => $q->where('is_active', true))
            // Skip riders already holding their cap of active orders —
            // prevents auto-dispatch from repeatedly selecting one busy rider
            // and having every claim bounce. The authoritative cap is still
            // enforced inside the claim transaction.
            ->when($maxConcurrent >= 1, function ($query) use ($maxConcurrent) {
                $query->whereDoesntHave('orders', function ($q) use ($maxConcurrent) {
                    $q->whereIn('status', OrderStatus::activeForRider())
                        ->when($maxConcurrent > 1, function ($qq) use ($maxConcurrent) {
                            $qq->groupBy('rider_id')
                                ->havingRaw('COUNT(*) >= ?', [$maxConcurrent]);
                        });
                });
            })
            ->withCount(['orders as active_orders_count' => fn ($q) => $q->whereIn('status', OrderStatus::activeForRider())])
            ->selectSub(
                OrderActivityLog::query()
                    ->selectRaw('MAX(created_at)')
                    ->where('event_type', EventType::RiderAssigned->value)
                    ->whereColumn('user_id', 'riders.user_id'),
                'last_assignment_at'
            )
            ->with(['latestLocation', 'user'])
            ->get();

        if ($riders->isEmpty()) {
            return collect();
        }

        // Reassignments record the new rider in metadata rather than as the actor.
        $reassignments = OrderActivityLog::query()
            ->where('event_type', EventType::RiderAssigned->value)
            ->whereIn('metadata->reassigned_to', $riders->pluck('id')->all())
            ->orderByDesc('created_at')
            ->get(['metadata', 'created_at'])
            ->unique(fn ($log) => $log->metadata['reassigned_to'])
            ->keyBy(fn ($log) => $log->metadata['reassigned_to']);

        $now = now();
        $freshSince = $now->copy()->subMinutes(max(0, (int) config('dispatch.location_freshness_minutes', 15)));

        return $riders->map(function (Rider $rider) use ($store, $freshSince, $now, $reassignments) {
            $location = $rider->latestLocation;
            $distanceKm = null;
            if ($location && $location->recorded_at && $location->recorded_at->between($freshSince, $now)
                && $location->latitude !== null && $location->longitude !== null
                && abs((float) $location->latitude) <= 90 && abs((float) $location->longitude) <= 180
                && $store->latitude !== null && $store->longitude !== null) {
                $distanceKm = GeoUtils::haversineDistance(
                    (float) $location->latitude, (float) $location->longitude,
                    (float) $store->latitude, (float) $store->longitude
                );
            }

            // Estimate whole minutes to the pickup store at the same average
            // speed used by dispatch suggestions. Straight-line distance is a
            // proxy for travel time, not a live road or traffic estimate.
            $travelMinutes = $distanceKm === null ? null : (int) ceil(($distanceKm * 1000) / (8.33 * 60));
            $lastAssigned = $rider->last_assignment_at;
            $reassignedAt = $reassignments->get($rider->id)?->created_at?->toDateTimeString();
            if ($reassignedAt !== null && ($lastAssigned === null || $reassignedAt > $lastAssigned)) {
                $lastAssigned = $reassignedAt;
            }

            return [
                'rider' => $rider,
                'distance_km' => $distanceKm,
                'eta_seconds' => $distanceKm === null ? null : max(60, (int) ceil($distanceKm * 1000 / 8.33)),
                'rank' => [
                    (int) $rider->active_orders_count,
                    $distanceKm === null ? 1 : 0,
                    $travelMinutes ?? 0,
                    $lastAssigned ?? '',
                    $distanceKm ?? 0,
                    $rider->id,
                ],
            ];
        })->sortBy('rank')->values();
    }

    public function maxFallbackStores(): int
    {
        return Config::get('dispatch.max_fallback_stores', 3);
    }

    public function maxAttempts(): int
    {
        return Config::get('dispatch.max_attempts', 5);
    }

    public function retryIntervalSeconds(): int
    {
        return (int) Config::get('dispatch.retry_interval_seconds', 60);
    }

    public function haversine(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        return GeoUtils::haversineDistance($lat1, $lng1, $lat2, $lng2);
    }
}
