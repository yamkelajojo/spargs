/**
 * RouteMap component test — renders the real component.
 *
 * The previous version only asserted that the module exports a function and
 * that a props object literal has the right typeofs; it never touched the
 * component. MapLibre is swapped for the passthrough mock in
 * __mocks__/@maplibre/maplibre-react-native.js, which keeps every prop we hand
 * the native module inspectable via testID.
 *
 * NOTE: RNTL v14 + React 19 renders asynchronously — `screen` is only usable
 * after the promise returned by render() settles, hence the awaits.
 */
import { render, screen } from '@testing-library/react-native';
import { describe, test, expect } from '@jest/globals';
import { RouteMap } from '../RouteMap';

// Canonical Google encoded-polyline example: three points.
const GEOMETRY = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';

describe('RouteMap', () => {
  test('renders store and delivery markers for numeric coordinates', async () => {
    await render(
      <RouteMap
        storeName="Canna Collective Durban Central"
        storeLat={-29.8167}
        storeLng={30.8833}
        deliveryAddress="12 Berea Road"
        deliveryLat={-29.835}
        deliveryLng={30.972}
      />,
    );

    const markers = screen.getAllByTestId('marker');
    expect(markers).toHaveLength(2);
    // MapLibre takes [longitude, latitude].
    expect(markers[0].props.lngLat).toEqual([30.8833, -29.8167]);
    expect(markers[1].props.lngLat).toEqual([30.972, -29.835]);
  });

  test('draws the decoded OSRM geometry as a polyline', async () => {
    await render(
      <RouteMap
        storeName="Canna Collective Musgrave"
        storeLat={-29.84}
        storeLng={30.99}
        deliveryAddress="1 Main Road"
        deliveryLat={-29.86}
        deliveryLng={31.0}
        geometry={GEOMETRY}
        source="osrm"
      />,
    );

    const coordinates = JSON.parse(screen.getByTestId('geojson-source').props.data).geometry.coordinates;
    expect(coordinates).toHaveLength(3);
    for (const [lng, lat] of coordinates) {
      expect(Number.isFinite(lng)).toBe(true);
      expect(Number.isFinite(lat)).toBe(true);
    }
    expect(screen.getByText(/Live OSRM routing/)).toBeTruthy();
  });

  test('falls back to a straight dashed line when there is no geometry', async () => {
    await render(
      <RouteMap
        storeName="Canna Collective Musgrave"
        storeLat={-29.84}
        storeLng={30.99}
        deliveryAddress="1 Main Road"
        deliveryLat={-29.86}
        deliveryLng={31.0}
        source="haversine_fallback"
      />,
    );

    const coordinates = JSON.parse(screen.getByTestId('geojson-source').props.data).geometry.coordinates;
    expect(coordinates).toHaveLength(2);
    expect(screen.getByText(/Straight-line estimate/)).toBeTruthy();
  });

  test('degrades to the info card when coordinates are unavailable', async () => {
    await render(
      <RouteMap storeName="Canna Collective Umgeni" deliveryAddress={null} distanceKm={2.3} />,
    );

    expect(screen.queryByTestId('route-map')).toBeNull();
    expect(screen.getByText('Canna Collective Umgeni')).toBeTruthy();
    expect(screen.getByText('Delivery address not set')).toBeTruthy();
    // Metrics still render without a map.
    expect(screen.getByText('2.3 km')).toBeTruthy();
  });

  test('never hands the map NaN, even for malformed geometry', async () => {
    await render(
      <RouteMap
        storeName="Canna Collective Musgrave"
        storeLat={-29.84}
        storeLng={30.99}
        deliveryAddress="1 Main Road"
        deliveryLat={-29.86}
        deliveryLng={31.0}
        geometry={'not a polyline !!!'}
      />,
    );

    // Whatever the decoder makes of garbage, the camera bounds, markers and
    // polyline must all stay finite — NaN coordinates render a blank map on device.
    const bounds = screen.getByTestId('camera').props.initialViewState.bounds;
    expect(bounds).toHaveLength(4);
    for (const value of bounds) {
      expect(Number.isFinite(value)).toBe(true);
    }
    for (const marker of screen.getAllByTestId('marker')) {
      expect(Number.isFinite(marker.props.lngLat[0])).toBe(true);
      expect(Number.isFinite(marker.props.lngLat[1])).toBe(true);
    }
    // Malformed geometry is now dropped before it reaches the map, so no line
    // source may be rendered at all; if one is, it must contain finite points.
    const source = screen.queryByTestId('geojson-source');
    if (source) {
      const coordinates = JSON.parse(source.props.data).geometry.coordinates;
      expect(coordinates.length).toBeGreaterThan(1);
      for (const [lng, lat] of coordinates) {
        expect(Number.isFinite(lng)).toBe(true);
        expect(Number.isFinite(lat)).toBe(true);
      }
    }
  });
});
