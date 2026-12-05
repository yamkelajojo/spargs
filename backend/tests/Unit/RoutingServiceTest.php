<?php

namespace Tests\Unit;

use App\Services\RouteResult;
use App\Services\RoutingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class RoutingServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_mock_provider_returns_known_values(): void
    {
        Config::set('routing.provider', 'mock');

        $service = new RoutingService;
        $result = $service->calculateRoute(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertInstanceOf(RouteResult::class, $result);
        $this->assertGreaterThan(0, $result->distanceKm);
        $this->assertGreaterThan(0, $result->durationMinutes);
        $this->assertEquals('mock_fallback', $result->source);
    }

    public function test_mock_provider_returns_null_geometry(): void
    {
        Config::set('routing.provider', 'mock');

        $service = new RoutingService;
        $geometry = $service->getRouteGeometry(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertNull($geometry);
    }

    public function test_haversine_fallback_when_osrm_unavailable(): void
    {
        Config::set('routing.provider', 'osrm');
        Config::set('routing.osrm_base_url', null);

        $service = new RoutingService;
        $result = $service->calculateRoute(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertInstanceOf(RouteResult::class, $result);
        $this->assertGreaterThan(0, $result->distanceKm);
        $this->assertEquals('haversine_fallback', $result->source);
        $this->assertNull($result->geometry);
    }

    public function test_osrm_used_when_configured_and_available(): void
    {
        Config::set('routing.provider', 'osrm');
        Config::set('routing.osrm_base_url', 'https://router.project-osrm.org');

        Http::fake([
            '*/route/*' => Http::response([
                'routes' => [[
                    'distance' => 5000,
                    'duration' => 300,
                    'geometry' => 'encoded_polyline',
                ]],
            ]),
        ]);

        $service = new RoutingService;
        $result = $service->calculateRoute(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertEquals('osrm', $result->source);
        $this->assertEquals(5.0, $result->distanceKm);
        $this->assertEquals(5, $result->durationMinutes);
        $this->assertEquals('encoded_polyline', $result->geometry);
    }

    public function test_osrm_failure_falls_back_to_haversine(): void
    {
        Config::set('routing.provider', 'osrm');
        Config::set('routing.osrm_base_url', 'https://router.project-osrm.org');

        Http::fake([
            '*/route/*' => Http::response(null, 500),
        ]);

        $service = new RoutingService;
        $result = $service->calculateRoute(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertEquals('haversine_fallback', $result->source);
        $this->assertGreaterThan(0, $result->distanceKm);
    }

    public function test_osrm_timeout_falls_back_to_haversine(): void
    {
        Config::set('routing.provider', 'osrm');
        Config::set('routing.osrm_base_url', 'https://router.project-osrm.org');

        Http::fake([
            '*/route/*' => fn () => throw new ConnectionException('Timeout'),
        ]);

        $service = new RoutingService;
        $result = $service->calculateRoute(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertEquals('haversine_fallback', $result->source);
    }

    public function test_get_route_geometry_returns_null_when_osrm_unavailable(): void
    {
        Config::set('routing.provider', 'osrm');
        Config::set('routing.osrm_base_url', null);

        $service = new RoutingService;
        $geometry = $service->getRouteGeometry(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertNull($geometry);
    }

    public function test_route_result_to_array(): void
    {
        $result = new RouteResult(
            distanceKm: 5.23,
            durationMinutes: 12,
            geometry: 'encoded',
            source: 'osrm',
        );

        $array = $result->toArray();

        $this->assertEquals([
            'distance_km' => 5.23,
            'duration_minutes' => 12,
            'geometry' => 'encoded',
            'source' => 'osrm',
            'geometry_precision' => 5,
        ], $array);
    }

    public function test_route_result_null_geometry(): void
    {
        $result = new RouteResult(
            distanceKm: 1.0,
            durationMinutes: 5,
            geometry: null,
            source: 'haversine_fallback',
        );

        $this->assertNull($result->geometry);
        $this->assertEquals('haversine_fallback', $result->source);
    }

    public function test_custom_osrm_base_url_overrides_config(): void
    {
        Config::set('routing.provider', 'osrm');
        Config::set('routing.osrm_base_url', 'https://default-osrm.example.com');

        Http::fake([
            '*/route/*' => Http::response([
                'routes' => [[
                    'distance' => 1000,
                    'duration' => 60,
                ]],
            ]),
        ]);

        $service = new RoutingService(osrmBaseUrl: 'https://custom-osrm.example.com');
        $result = $service->calculateRoute(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertEquals('osrm', $result->source);
    }

    public function test_valhalla_returns_road_route_with_polyline(): void
    {
        Config::set('routing.provider', 'valhalla');
        Config::set('routing.valhalla_base_url', 'http://valhalla.test:8002');

        Http::fake([
            '*/route' => Http::response([
                'trip' => [
                    'summary' => ['length' => 4.2, 'time' => 600],
                    'legs' => [['shape' => '_p~iF~ps|U_ulLnnqC']],
                ],
            ]),
        ]);

        $result = (new RoutingService)->calculateRoute(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertEquals('valhalla', $result->source);
        $this->assertEquals(4.2, $result->distanceKm);
        $this->assertEquals(10, $result->durationMinutes);
        $this->assertEquals('_p~iF~ps|U_ulLnnqC', $result->geometry);
        $this->assertEquals(6, $result->geometryPrecision);
    }

    public function test_valhalla_failure_falls_back_to_haversine(): void
    {
        Config::set('routing.provider', 'valhalla');
        Config::set('routing.valhalla_base_url', 'http://valhalla.test:8002');

        Http::fake(['*/route' => Http::response(null, 500)]);

        $result = (new RoutingService)->calculateRoute(-29.8587, 31.0218, -29.8600, 31.0200);

        $this->assertEquals('haversine_fallback', $result->source);
        $this->assertNull($result->geometry);
        $this->assertGreaterThan(0, $result->distanceKm);
    }

    public function test_match_trace_returns_road_matched_trail(): void
    {
        Config::set('routing.provider', 'valhalla');
        Config::set('routing.valhalla_base_url', 'http://valhalla.test:8002');

        Http::fake([
            '*/trace_route' => Http::response([
                'trip' => [
                    'summary' => ['length' => 3.5],
                    'legs' => [['shape' => '_ matched road shape']],
                ],
            ]),
        ]);

        $matched = (new RoutingService)->matchTrace([
            ['latitude' => -29.8587, 'longitude' => 31.0218],
            ['latitude' => -29.8600, 'longitude' => 31.0250],
        ]);

        $this->assertEquals([
            'geometry' => '_ matched road shape',
            'geometry_precision' => 6,
            'distance_km' => 3.5,
            'source' => 'valhalla',
        ], $matched);
    }

    public function test_match_trace_is_disabled_for_other_providers(): void
    {
        Config::set('routing.provider', 'haversine');
        Config::set('routing.valhalla_base_url', 'http://valhalla.test:8002');

        $matched = (new RoutingService)->matchTrace([
            ['latitude' => -29.8587, 'longitude' => 31.0218],
            ['latitude' => -29.8600, 'longitude' => 31.0250],
        ]);

        $this->assertNull($matched);
    }
}
