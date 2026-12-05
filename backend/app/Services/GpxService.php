<?php

namespace App\Services;

/**
 * Renders rider trail points and an optional map-matched polyline as a
 * GPX 1.1 document. Pure: it performs no I/O and touches no global state.
 */
class GpxService
{
    /**
     * @param  list<array{latitude: float, longitude: float, recorded_at: ?string}>  $points
     */
    public static function build(
        array $points,
        ?string $matchedGeometry = null,
        int $matchedPrecision = 6,
        string $name = 'Order trail'
    ): string {
        $writer = new \XMLWriter();
        $writer->openMemory();
        $writer->startDocument('1.0', 'UTF-8');
        $writer->startElement('gpx');
        $writer->writeAttribute('version', '1.1');
        $writer->writeAttribute('creator', 'CannaCollective');
        $writer->writeAttribute('xmlns', 'http://www.topografix.com/GPX/1/1');

        $writer->startElement('metadata');
        $writer->writeElement('name', $name);
        $writer->endElement();

        $writer->startElement('trk');
        $writer->writeElement('name', $name);
        $writer->startElement('trkseg');

        foreach ($points as $point) {
            $writer->startElement('trkpt');
            $writer->writeAttribute('lat', self::coordinate($point['latitude'] ?? null));
            $writer->writeAttribute('lon', self::coordinate($point['longitude'] ?? null));

            $recordedAt = $point['recorded_at'] ?? null;
            if (is_string($recordedAt) && $recordedAt !== '') {
                $writer->writeElement('time', $recordedAt);
            }

            $writer->endElement();
        }

        $writer->endElement();
        $writer->endElement();

        if (is_string($matchedGeometry) && $matchedGeometry !== '') {
            $decoded = PolylineDecoder::decode($matchedGeometry, $matchedPrecision);

            if ($decoded !== []) {
                $writer->startElement('rte');
                $writer->writeElement('name', $name.' (road-matched)');

                foreach ($decoded as $coordinate) {
                    $writer->startElement('rtept');
                    $writer->writeAttribute('lat', self::coordinate($coordinate['lat'] ?? null));
                    $writer->writeAttribute('lon', self::coordinate($coordinate['lon'] ?? null));
                    $writer->endElement();
                }

                $writer->endElement();
            }
        }

        $writer->endElement();
        $writer->endDocument();

        return self::stripDeclarationNewline($writer->outputMemory(true));
    }

    private static function coordinate(mixed $value): string
    {
        return number_format((float) $value, 7, '.', '');
    }

    /**
     * XMLWriter inserts a line break after the declaration; remove it so the
     * declaration is immediately followed by the <gpx> root element.
     */
    private static function stripDeclarationNewline(string $xml): string
    {
        return preg_replace('/^(<\?xml[^>]*\?>)\R/', '$1', $xml, 1) ?? $xml;
    }
}
