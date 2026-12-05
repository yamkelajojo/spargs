<?php

namespace Tests\Unit;

use App\Services\PolylineDecoder;
use PHPUnit\Framework\TestCase;

class PolylineDecoderTest extends TestCase
{
    public function test_decodes_known_polyline_at_precision_five(): void
    {
        // Canonical Google example: 38.5,-120.2 / 40.7,-120.95 / 43.252,-126.453.
        $decoded = PolylineDecoder::decode('_p~iF~ps|U_ulLnnqC_mqNvxq`@');

        $this->assertCoordinates(
            [[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]],
            $decoded,
            0.00001
        );
    }

    public function test_decodes_at_precision_six(): void
    {
        // 'vwl}w@omldz@fpA_gE' encodes the two Durban points below at precision 6.
        $decoded = PolylineDecoder::decode('vwl}w@omldz@fpA_gE', 6);

        $this->assertCoordinates(
            [[-29.8587, 31.0218], [-29.8600, 31.0250]],
            $decoded,
            0.000001
        );
    }

    public function test_empty_string_returns_empty_array(): void
    {
        $this->assertSame([], PolylineDecoder::decode(''));
    }

    /**
     * @param  list<array{0: float, 1: float}>  $expected  pairs of [lat, lon]
     * @param  list<array{lat: float, lon: float}>  $decoded
     */
    private function assertCoordinates(array $expected, array $decoded, float $delta): void
    {
        $this->assertCount(count($expected), $decoded);

        foreach ($expected as $index => [$latitude, $longitude]) {
            $this->assertArrayHasKey('lat', $decoded[$index]);
            $this->assertArrayHasKey('lon', $decoded[$index]);
            $this->assertEqualsWithDelta($latitude, $decoded[$index]['lat'], $delta);
            $this->assertEqualsWithDelta($longitude, $decoded[$index]['lon'], $delta);
        }
    }
}
