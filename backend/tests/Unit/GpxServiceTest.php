<?php

namespace Tests\Unit;

use App\Services\GpxService;
use PHPUnit\Framework\TestCase;

class GpxServiceTest extends TestCase
{
    private const ROOT = '<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="CannaCollective" xmlns="http://www.topografix.com/GPX/1/1">';

    public function test_builds_well_formed_gpx_with_track_points_and_times(): void
    {
        $points = [
            ['latitude' => -29.85, 'longitude' => 31.02, 'recorded_at' => '2026-11-17T10:00:00Z'],
            ['latitude' => -29.86, 'longitude' => 31.025, 'recorded_at' => '2026-11-17T10:05:00Z'],
        ];

        $gpx = GpxService::build($points);

        $this->assertStringStartsWith(self::ROOT, $gpx);
        $this->assertStringContainsString('<trk><name>Order trail</name><trkseg>', $gpx);
        $this->assertStringContainsString('<trkpt lat="-29.8500000" lon="31.0200000">', $gpx);
        $this->assertStringContainsString('<trkpt lat="-29.8600000" lon="31.0250000">', $gpx);
        $this->assertSame(2, substr_count($gpx, '<trkpt '));
        $this->assertStringContainsString('<time>2026-11-17T10:00:00Z</time>', $gpx);
        $this->assertStringContainsString('<time>2026-11-17T10:05:00Z</time>', $gpx);
        $this->assertStringContainsString('<metadata><name>Order trail</name></metadata>', $gpx);
        $this->assertStringNotContainsString('<ele>', $gpx);

        $this->assertParsesCleanly($gpx);
    }

    public function test_includes_route_when_matched_geometry_present(): void
    {
        // 'vwl}w@omldz@fpA_gE' encodes two Durban points at precision 6.
        $gpx = GpxService::build([], 'vwl}w@omldz@fpA_gE', 6);

        $this->assertStringContainsString('<rte><name>Order trail (road-matched)</name>', $gpx);
        $this->assertGreaterThanOrEqual(1, substr_count($gpx, '<rtept'));
        $this->assertParsesCleanly($gpx);
    }

    public function test_empty_points_produce_empty_track_and_no_route(): void
    {
        $gpx = GpxService::build([], null);

        $this->assertParsesCleanly($gpx);
        $this->assertStringContainsString('<trkseg/>', $gpx);
        $this->assertStringNotContainsString('<trkpt', $gpx);
        $this->assertStringNotContainsString('<rtept', $gpx);
    }

    public function test_escapes_xml_special_characters_in_name(): void
    {
        $gpx = GpxService::build([], null, 6, 'Order A & B <x>');

        $xml = $this->assertParsesCleanly($gpx);
        $xml->registerXPathNamespace('g', 'http://www.topografix.com/GPX/1/1');
        $names = $xml->xpath('//g:name');
        $this->assertNotFalse($names);
        $this->assertCount(2, $names); // metadata name and track name
        $this->assertSame('Order A & B <x>', (string) $names[0]);
        $this->assertSame('Order A & B <x>', (string) $names[1]);
    }

    /**
     * Assert the document is well formed with no libxml warnings/errors.
     */
    private function assertParsesCleanly(string $gpx): \SimpleXMLElement
    {
        $previous = libxml_use_internal_errors(true);
        libxml_clear_errors();

        $xml = simplexml_load_string($gpx);
        $errors = libxml_get_errors();

        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $this->assertNotFalse($xml);
        $this->assertSame([], $errors);

        return $xml;
    }
}
