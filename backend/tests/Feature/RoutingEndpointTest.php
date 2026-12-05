<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * /routing/geometry must always return metrics alongside the polyline so map
 * clients can label the distance/estimate truthfully instead of hardcoding one.
 */
class RoutingEndpointTest extends TestCase
{
    use RefreshDatabase;

    private function coords(): array
    {
        return [
            'from_lat' => -29.8587,
            'from_lng' => 31.0218,
            'to_lat' => -29.8600,
            'to_lng' => 31.0200,
        ];
    }

    public function test_geometry_returns_metrics_even_when_osrm_is_unavailable(): void
    {
        Config::set('routing.provider', 'osrm');
        Config::set('routing.osrm_base_url', null);

        $response = $this->getJson('/api/routing/geometry?'.http_build_query($this->coords()));

        $response->assertOk()
            ->assertJsonPath('source', 'haversine_fallback')
            ->assertJsonPath('geometry', null);

        $this->assertArrayHasKey('distance_km', $response->json());
        $this->assertArrayHasKey('duration_minutes', $response->json());
        $this->assertGreaterThan(0, $response->json('distance_km'));
        $this->assertGreaterThan(0, $response->json('duration_minutes'));
    }

    public function test_geometry_returns_osrm_geometry_and_metrics(): void
    {
        Config::set('routing.provider', 'osrm');
        Config::set('routing.osrm_base_url', 'https://router.project-osrm.org');

        Http::fake([
            '*/route/*' => Http::response([
                'routes' => [[
                    'distance' => 4200,
                    'duration' => 600,
                    'geometry' => 'encoded_polyline',
                ]],
            ]),
        ]);

        $response = $this->getJson('/api/routing/geometry?'.http_build_query($this->coords()));

        $response->assertOk()
            ->assertJsonPath('source', 'osrm')
            ->assertJsonPath('geometry', 'encoded_polyline')
            ->assertJsonPath('distance_km', 4.2)
            ->assertJsonPath('duration_minutes', 10);
    }

    public function test_route_endpoint_shape_is_unchanged(): void
    {
        Config::set('routing.provider', 'osrm');
        Config::set('routing.osrm_base_url', null);

        $response = $this->getJson('/api/routing/route?'.http_build_query($this->coords()));

        $response->assertOk()
            ->assertJsonPath('source', 'haversine_fallback')
            ->assertJsonStructure(['distance_km', 'duration_minutes', 'geometry', 'source']);
    }

    public function test_geometry_returns_valhalla_geometry_and_precision(): void
    {
        Config::set('routing.provider', 'valhalla');
        Config::set('routing.valhalla_base_url', 'http://valhalla.test:8002');

        Http::fake([
            '*/route' => Http::response([
                'trip' => [
                    'summary' => ['length' => 6.4, 'time' => 900],
                    'legs' => [['shape' => '_p~iF~ps|U_ulLnnqC']],
                ],
            ]),
        ]);

        $response = $this->getJson('/api/routing/geometry?'.http_build_query($this->coords()));

        $response->assertOk()
            ->assertJsonPath('source', 'valhalla')
            ->assertJsonPath('geometry', '_p~iF~ps|U_ulLnnqC')
            ->assertJsonPath('geometry_precision', 6)
            ->assertJsonPath('distance_km', 6.4)
            ->assertJsonPath('duration_minutes', 15);
    }

    public function test_geometry_rejects_out_of_range_coordinates(): void
    {
        $coords = $this->coords();
        $coords['from_lat'] = 999;

        $this->getJson('/api/routing/geometry?'.http_build_query($coords))->assertStatus(422);
    }

    /*
     * Fixture provenance: captured live from the local Valhalla service
     * (127.0.0.1:8002, v3.9.3) with a Durban POST to /route using
     * format=osrm, costing=auto, banner_instructions=true,
     * voice_instructions=true and en-US directions_options. This is a real
     * OSRM-format response (polyline precision 6) containing code=Ok, a route
     * with geometry, a leg whose steps carry both bannerInstructions and
     * voiceInstructions, and two waypoints. It replaces the earlier fixture
     * that was derived from Ferrostar's own adapter fixture while Valhalla was
     * unavailable; the OSRM envelope and instruction fields remain intact so
     * the adapter-facing contract is exercised faithfully.
     */
    private function osrmFixture(): array
    {
        return json_decode(file_get_contents(__DIR__.'/../Fixtures/valhalla-osrm-route.json'), true);
    }

    private function navigationRequestBody(): array
    {
        return [
            'format' => 'osrm',
            'costing' => 'auto',
            'locations' => [
                ['lat' => -29.8587, 'lon' => 31.0218],
                ['lat' => -29.8600, 'lon' => 31.0300],
            ],
            'banner_instructions' => true,
            'voice_instructions' => true,
            'options' => ['marker' => 'verbatim-passthrough'],
        ];
    }

    public function test_navigation_passthrough_forwards_body_verbatim_to_valhalla(): void
    {
        Config::set('routing.valhalla_base_url', 'http://valhalla.test');

        $fixture = $this->osrmFixture();
        $sentBody = $this->navigationRequestBody();

        Http::fake(['*/route' => Http::response($fixture, 200)]);

        $response = $this->postJson('/api/routing/navigation-route', $sentBody);

        $response->assertOk()->assertExactJson($fixture);

        Http::assertSentCount(1);
        Http::assertSent(fn ($request) => str_ends_with($request->url(), '/route')
            && json_decode($request->body(), true) === $sentBody);
    }

    public function test_navigation_passthrough_rejects_malformed_body(): void
    {
        Config::set('routing.valhalla_base_url', 'http://valhalla.test');

        $this->call('POST', '/api/routing/navigation-route', [], [], [], ['CONTENT_TYPE' => 'text/plain'], 'not-json')
            ->assertStatus(422);

        $this->postJson('/api/routing/navigation-route', ['format' => 'osrm'])
            ->assertStatus(422);
    }

    public function test_navigation_passthrough_returns_502_when_valhalla_unavailable(): void
    {
        Config::set('routing.valhalla_base_url', 'http://valhalla.test');

        Http::fake(['*/route' => fn () => throw new ConnectionException()]);

        $this->postJson('/api/routing/navigation-route', $this->navigationRequestBody())
            ->assertStatus(502)
            ->assertJsonPath('error', 'Routing service unavailable');
    }
}
