import { useEffect, useMemo, useRef } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map as MapLibreMap,
  Marker,
  type CameraRef,
  type InitialViewState,
} from '@maplibre/maplibre-react-native';
import { OSM_RASTER_STYLE } from '../../lib/mapStyles';
import type { LatLng } from '../../lib/polyline';

export interface SpargsMapMarker {
  id: string;
  point: LatLng;
  anchor?: 'center' | 'bottom';
  children: ReactElement;
}

export interface SpargsMapLine {
  id: string;
  points: LatLng[];
  color: string;
  width?: number;
  dashed?: boolean;
}

interface SpargsMapProps {
  markers?: SpargsMapMarker[];
  lines?: SpargsMapLine[];
  /** Fallback centre when there is nothing to fit. Kokstad CBD by default. */
  center?: LatLng;
  zoom?: number;
  /** Screen-point padding kept around fitted content. */
  padding?: number;
  /** Pan/zoom gestures. Preview maps pass false. */
  interactive?: boolean;
  mapStyle?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const KOKSTAD_CBD: LatLng = { lat: -30.5472, lng: 29.4244 };
const SINGLE_POINT_ZOOM = 14;
const FIT_DURATION_MS = 250;

type Bounds = [west: number, south: number, east: number, north: number];

/** [west, south, east, north] over every finite point, or null when empty. */
function computeBounds(points: LatLng[]): Bounds | null {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  let seen = 0;

  for (const point of points) {
    if (!Number.isFinite(point?.lat) || !Number.isFinite(point?.lng)) continue;
    west = Math.min(west, point.lng);
    east = Math.max(east, point.lng);
    south = Math.min(south, point.lat);
    north = Math.max(north, point.lat);
    seen += 1;
  }

  return seen === 0 ? null : [west, south, east, north];
}

function lineData(line: SpargsMapLine): string {
  return JSON.stringify({
    type: 'Feature',
    id: line.id,
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: line.points.map((point) => [point.lng, point.lat]),
    },
  });
}

/**
 * MapLibre-based map shared by the non-navigation mobile surfaces
 * (delivery route preview, live tracking, route explorer).
 *
 * MapLibre is already the app's map renderer for rider navigation, and unlike
 * react-native-maps it needs no Google Maps key on Android. Coordinates are
 * `{ lat, lng }` objects at this boundary; MapLibre's `[lng, lat]` order is an
 * implementation detail kept inside this file.
 */
export function SpargsMap({
  markers = [],
  lines = [],
  center = KOKSTAD_CBD,
  zoom = 13,
  padding = 40,
  interactive = true,
  mapStyle = OSM_RASTER_STYLE,
  style,
  testID = 'spargs-map',
}: SpargsMapProps) {
  const cameraRef = useRef<CameraRef>(null);
  const lastFit = useRef<string | null>(null);

  const contentPoints = useMemo(
    () => [...markers.map((marker) => marker.point), ...lines.flatMap((line) => line.points)],
    [markers, lines],
  );
  const bounds = useMemo(() => computeBounds(contentPoints), [contentPoints]);

  const viewPadding = {
    top: padding,
    right: padding,
    bottom: padding,
    left: padding,
  };

  // The native Camera reads this once on mount; later data is fitted through
  // the imperative ref below. Freezing it in a ref keeps re-renders from
  // resetting the viewport.
  const initialViewState = useRef<InitialViewState>(
    bounds
      ? { bounds, padding: viewPadding }
      : { center: [center.lng, center.lat], zoom },
  );

  // Fit whenever the content changes (data can arrive after mount, e.g. the
  // rider's live position). The key guard skips re-fits when only the array
  // identity changed.
  useEffect(() => {
    const camera = cameraRef.current;
    if (!camera || !bounds) return;

    const key = bounds.join(',');
    if (lastFit.current === key) return;
    lastFit.current = key;

    const [west, south, east, north] = bounds;
    if (east - west < 1e-6 && north - south < 1e-6) {
      camera.easeTo({ center: [west, south], zoom: SINGLE_POINT_ZOOM, duration: FIT_DURATION_MS });
      return;
    }
    camera.fitBounds(bounds, { padding: viewPadding, duration: FIT_DURATION_MS });
  }, [bounds, padding]);

  return (
    <MapLibreMap
      testID={testID}
      style={[styles.map, style]}
      mapStyle={mapStyle}
      dragPan={interactive}
      touchZoom={interactive}
      doubleTapZoom={interactive}
      doubleTapHoldZoom={interactive}
      touchRotate={interactive}
      touchPitch={interactive}
      logo={false}
      compass={false}
    >
      <Camera ref={cameraRef} initialViewState={initialViewState.current} minZoom={2} maxZoom={18} />

      {lines.map((line) =>
        line.points.length > 1 ? (
          <GeoJSONSource key={line.id} id={`spargs-line-${line.id}`} data={lineData(line)}>
            <Layer
              id={`spargs-line-${line.id}`}
              type="line"
              layout={{ 'line-join': 'round', 'line-cap': 'round' }}
              paint={{
                'line-color': line.color,
                'line-width': line.width ?? 3,
                ...(line.dashed ? { 'line-dasharray': [2, 2] } : {}),
              }}
            />
          </GeoJSONSource>
        ) : null,
      )}

      {markers.map((marker) => (
        <Marker
          key={marker.id}
          id={marker.id}
          lngLat={[marker.point.lng, marker.point.lat]}
          anchor={marker.anchor ?? 'center'}
        >
          {marker.children}
        </Marker>
      ))}
    </MapLibreMap>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});
