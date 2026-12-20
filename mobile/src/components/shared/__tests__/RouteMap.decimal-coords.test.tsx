/**
 * RouteMap against the real API wire shape.
 *
 * The backend casts coordinates with Laravel's `decimal:7`, so a delivery
 * arrives as `delivery_latitude: "-29.8350000"` — a string, even though the
 * prop types say `number`. MapLibre reads coordinates as native doubles, and
 * the old bounding-region midpoint did `("-29.81" + "-29.83") / 2`, which
 * concatenates and yields NaN: the map silently rendered nothing.
 *
 * Every value here is copied from a live GET /api/rider/active-deliveries
 * response. MapLibre is swapped for the passthrough mock in
 * __mocks__/@maplibre/maplibre-react-native.js, which keeps the props we hand
 * the native module inspectable.
 */
import { render, screen } from '@testing-library/react-native';
import { describe, test, expect } from '@jest/globals';
import { RouteMap } from '../RouteMap';

const WIRE = {
  storeLat: '-29.8167000',
  storeLng: '30.8833000',
  deliveryLat: '-29.8350000',
  deliveryLng: '30.9720000',
  distanceKm: '1.47',
  durationMinutes: '9',
};

/**
 * RNTL v14 + React 19 renders asynchronously: `screen` is only populated once
 * the returned promise settles, so every render here is awaited. (Skipping the
 * await is what made earlier map tests fall back to asserting literals instead
 * of the component.)
 */
async function renderRouteMap(overrides: Partial<Parameters<typeof RouteMap>[0]> = {}) {
  await render(
    <RouteMap
      storeName="Canna Collective Durban Central"
      deliveryAddress="12 Berea Road"
      storeLat={WIRE.storeLat}
      storeLng={WIRE.storeLng}
      deliveryLat={WIRE.deliveryLat}
      deliveryLng={WIRE.deliveryLng}
      distanceKm={WIRE.distanceKm}
      durationMinutes={WIRE.durationMinutes}
      source="haversine_fallback"
      {...overrides}
    />,
  );
}

describe('RouteMap — decimal-string coordinates from the API', () => {
  test('hands the native map a finite numeric bounds', async () => {
    await renderRouteMap();

    const bounds = screen.getByTestId('camera').props.initialViewState.bounds;
    expect(bounds).toHaveLength(4);
    for (const value of bounds) {
      expect(typeof value).toBe('number');
      expect(Number.isFinite(value)).toBe(true);
    }
    // [west, south, east, north] over the store and the delivery address.
    expect(bounds[0]).toBeCloseTo(30.8833, 6);
    expect(bounds[1]).toBeCloseTo(-29.835, 6);
    expect(bounds[2]).toBeCloseTo(30.972, 6);
    expect(bounds[3]).toBeCloseTo(-29.8167, 6);
  });

  test('places both markers at numeric coordinates', async () => {
    await renderRouteMap();

    const markers = screen.getAllByTestId('marker');
    expect(markers).toHaveLength(2);
    for (const marker of markers) {
      expect(typeof marker.props.lngLat[0]).toBe('number');
      expect(typeof marker.props.lngLat[1]).toBe('number');
      expect(Number.isFinite(marker.props.lngLat[0])).toBe(true);
      expect(Number.isFinite(marker.props.lngLat[1])).toBe(true);
    }
    expect(markers[0].props.lngLat).toEqual([30.8833, -29.8167]);
    expect(markers[1].props.lngLat).toEqual([30.972, -29.835]);
  });

  test('draws the straight-line fallback with numeric coordinates', async () => {
    await renderRouteMap();

    const coordinates = JSON.parse(screen.getByTestId('geojson-source').props.data).geometry.coordinates;
    expect(coordinates).toHaveLength(2);
    for (const [lng, lat] of coordinates) {
      expect(typeof lng).toBe('number');
      expect(typeof lat).toBe('number');
    }
  });

  test('formats distance and duration from decimal strings', async () => {
    await renderRouteMap();

    expect(screen.getByText('1.5 km')).toBeTruthy();
    expect(screen.getByText('9 min')).toBeTruthy();
  });

  test('still degrades to the info card when coordinates are absent', async () => {
    await renderRouteMap({
      storeLat: null,
      storeLng: null,
      deliveryLat: undefined,
      deliveryLng: undefined,
      deliveryAddress: null,
    });

    expect(screen.queryByTestId('route-map')).toBeNull();
    expect(screen.getByText('Delivery address not set')).toBeTruthy();
  });

  test('treats unusable coordinates as absent rather than rendering a broken map', async () => {
    await renderRouteMap({ storeLat: 'not-a-coordinate', storeLng: WIRE.storeLng });

    expect(screen.queryByTestId('route-map')).toBeNull();
  });
});
