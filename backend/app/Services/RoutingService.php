<?php

namespace App\Services;

use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;

class RoutingService
{
    /** Polyline precision (1e-6) used by Valhalla-encoded shapes. */
    public const VALHALLA_GEOMETRY_PRECISION = 6;

    public function __construct(
        private ?string $osrmBaseUrl = null,
        private ?string $valhallaBaseUrl = null,
    ) {
        $this->osrmBaseUrl = $this->osrmBaseUrl ?? Config::get('routing.osrm_base_url');
        $this->valhallaBaseUrl = $this->valhallaBaseUrl ?? Config::get('routing.valhalla_base_url');
    }

    /**
     * Calculate distance and duration between two coordinates.
     * Uses the configured road router and falls back to a straight-line estimate.
     */
    public function calculateRoute(float $fromLat, float $fromLng, float $toLat, float $toLng): RouteResult
    {
        $provider = Config::get('routing.provider', 'osrm');

        if ($provider === 'mock') {
            $mock = new MockRoutingProvider;

            return $mock->calculateRoute($fromLat, $fromLng, $toLat, $toLng);
        }

        if ($provider === 'valhalla' && $this->valhallaBaseUrl) {
            try {
                return $this->fetchFromValhalla($fromLat, $fromLng, $toLat, $toLng);
            } catch (\Throwable $e) {
                report($e);
            }
        }

        if ($this->osrmBaseUrl && $provider === 'osrm') {
            try {
                return $this->fetchFromOsrm($fromLat, $fromLng, $toLat, $toLng);
            } catch (\Throwable $e) {
                // Fall back to haversine if OSRM fails
            }
        }

        // Fallback: straight-line distance with estimated duration
        $distanceKm = GeoUtils::haversineDistance($fromLat, $fromLng, $toLat, $toLng);
        $durationMinutes = $this->estimateDuration($distanceKm);

        return new RouteResult(
            distanceKm: round($distanceKm, 2),
            durationMinutes: $durationMinutes,
            geometry: null,
            source: 'haversine_fallback',
        );
    }

    /**
     * Get route geometry (encoded polyline) if available from the router.
     */
    public function getRouteGeometry(float $fromLat, float $fromLng, float $toLat, float $toLng): ?string
    {
        $provider = Config::get('routing.provider', 'osrm');

        if ($provider === 'mock') {
            $mock = new MockRoutingProvider;

            return $mock->getRouteGeometry($fromLat, $fromLng, $toLat, $toLng);
        }

        if ($provider === 'valhalla' && $this->valhallaBaseUrl) {
            try {
                return $this->fetchFromValhalla($fromLat, $fromLng, $toLat, $toLng)->geometry;
            } catch (\Throwable $e) {
                report($e);
            }
        }

        if (! $this->osrmBaseUrl || $provider !== 'osrm') {
            return null;
        }

        try {
            $response = Http::timeout(2)->connectTimeout(1)->get("{$this->osrmBaseUrl}/route/v1/driving/{$fromLng},{$fromLat};{$toLng},{$toLat}", [
                'overview' => 'full',
                'geometries' => 'polyline',
                'steps' => 'false',
            ]);

            if ($response->successful()) {
                $data = $response->json();
                if (isset($data['routes'][0]['geometry'])) {
                    return $data['routes'][0]['geometry'];
                }
            }
        } catch (\Throwable $e) {
            // OSRM unavailable
        }

        return null;
    }

    /** Match recorded GPS positions to the road network. */
    public function matchTrace(array $points): ?array
    {
        if (Config::get('routing.provider') !== 'valhalla' || ! $this->valhallaBaseUrl || count($points) < 2) {
            return null;
        }

        $shape = array_map(fn (array $point) => [
            'lat' => (float) $point['latitude'],
            'lon' => (float) $point['longitude'],
        ], $points);

        $response = Http::timeout(10)->connectTimeout(5)->retry(2, 300)->post(rtrim($this->valhallaBaseUrl, '/').'/trace_route', [
            'shape' => $shape,
            'costing' => 'auto',
            'shape_match' => 'map_snap',
            'directions_options' => ['units' => 'kilometers'],
        ]);

        if (! $response->successful()) {
            throw new \RuntimeException('Valhalla trace matching failed: '.$response->status());
        }

        $trip = $response->json('trip');
        $summary = $trip['summary'] ?? null;
        $geometry = $trip['legs'][0]['shape'] ?? null;
        if (! is_array($summary) || ! is_numeric($summary['length'] ?? null) || ! is_string($geometry)) {
            throw new \RuntimeException('Invalid Valhalla trace response');
        }

        return [
            'geometry' => $geometry,
            'geometry_precision' => self::VALHALLA_GEOMETRY_PRECISION,
            'distance_km' => round((float) $summary['length'], 2),
            'source' => 'valhalla',
        ];
    }

    /**
     * Fetch route from OSRM.
     */
    private function fetchFromOsrm(float $fromLat, float $fromLng, float $toLat, float $toLng): RouteResult
    {
        $response = Http::timeout(2)->connectTimeout(1)->get("{$this->osrmBaseUrl}/route/v1/driving/{$fromLng},{$fromLat};{$toLng},{$toLat}", [
            'overview' => 'full',
            'geometries' => 'polyline',
            'steps' => 'false',
        ]);

        if (! $response->successful()) {
            throw new \RuntimeException('OSRM request failed: '.$response->status());
        }

        $data = $response->json();

        if (! isset($data['routes'][0]['distance'], $data['routes'][0]['duration'])) {
            throw new \RuntimeException('Invalid OSRM response');
        }

        $distanceKm = $data['routes'][0]['distance'] / 1000; // meters to km
        $durationMinutes = ceil($data['routes'][0]['duration'] / 60); // seconds to minutes

        $geometry = $data['routes'][0]['geometry'] ?? null;

        return new RouteResult(
            distanceKm: round($distanceKm, 2),
            durationMinutes: $durationMinutes,
            geometry: $geometry,
            source: 'osrm',
        );
    }

    /** Fetch a road route from a self-hosted Valhalla instance. */
    private function fetchFromValhalla(float $fromLat, float $fromLng, float $toLat, float $toLng): RouteResult
    {
        $response = Http::timeout(10)->connectTimeout(5)->retry(2, 300)->post(rtrim($this->valhallaBaseUrl, '/').'/route', [
            'locations' => [
                ['lat' => $fromLat, 'lon' => $fromLng],
                ['lat' => $toLat, 'lon' => $toLng],
            ],
            'costing' => 'auto',
            'units' => 'kilometers',
            'directions_options' => ['units' => 'kilometers'],
        ]);

        if (! $response->successful()) {
            throw new \RuntimeException('Valhalla request failed: '.$response->status());
        }

        $trip = $response->json('trip');
        $summary = $trip['summary'] ?? null;
        $shape = $trip['legs'][0]['shape'] ?? null;
        if (! is_array($summary) || ! is_numeric($summary['length'] ?? null) || ! is_numeric($summary['time'] ?? null) || ! is_string($shape)) {
            throw new \RuntimeException('Invalid Valhalla route response');
        }

        return new RouteResult(
            distanceKm: round((float) $summary['length'], 2),
            durationMinutes: (int) ceil(((float) $summary['time']) / 60),
            geometry: $shape,
            source: 'valhalla',
            geometryPrecision: self::VALHALLA_GEOMETRY_PRECISION,
        );
    }

    /**
     * Estimate delivery duration based on distance (motorbike in urban traffic).
     */
    private function estimateDuration(float $distanceKm): int
    {
        // Average motorbike speed in urban Durban: ~25 km/h
        // Add 5 minutes for pickup/dropoff
        $travelMinutes = ($distanceKm / 25) * 60;

        return (int) ceil($travelMinutes + 5);
    }
}

class RouteResult
{
    public function __construct(
        public readonly float $distanceKm,
        public readonly int $durationMinutes,
        public readonly ?string $geometry,
        public readonly string $source,
        public readonly int $geometryPrecision = 5,
    ) {}

    public function toArray(): array
    {
        return [
            'distance_km' => $this->distanceKm,
            'duration_minutes' => $this->durationMinutes,
            'geometry' => $this->geometry,
            'source' => $this->source,
            'geometry_precision' => $this->geometryPrecision,
        ];
    }
}
