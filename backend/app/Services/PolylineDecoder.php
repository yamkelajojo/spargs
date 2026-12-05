<?php

namespace App\Services;

class PolylineDecoder
{
    /**
     * Decode a Google encoded polyline into an ordered list of coordinates.
     *
     * @return list<array{lat: float, lon: float}>
     */
    public static function decode(string $encoded, int $precision = 5): array
    {
        $factor = 10 ** $precision;
        $coordinates = [];
        $index = 0;
        $length = strlen($encoded);
        $latitude = 0;
        $longitude = 0;

        while ($index < $length) {
            $latitude += self::readValue($encoded, $index);
            $longitude += self::readValue($encoded, $index);

            $coordinates[] = [
                'lat' => $latitude / $factor,
                'lon' => $longitude / $factor,
            ];
        }

        return $coordinates;
    }

    /**
     * Read one signed delta value from the encoded stream, advancing $index.
     */
    private static function readValue(string $encoded, int &$index): int
    {
        $result = 0;
        $shift = 0;

        do {
            $byte = ord($encoded[$index]) - 63;
            $index++;
            $result |= ($byte & 0x1F) << $shift;
            $shift += 5;
        } while ($byte >= 0x20);

        return ($result & 1) ? ~($result >> 1) : ($result >> 1);
    }
}
