import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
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
  /**
   * Android renderer. `texture` is the default because a SurfaceView paints
   * over sibling React Native overlays (metric chips, waiting banners) and
   * ignores borderRadius. Rider navigation keeps `surface` for speed.
   */
  androidView?: 'surface' | 'texture';
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const KOKSTAD_CBD: LatLng = { lat: -30.5472, lng: 29.4244 };
const SINGLE_POINT_ZOOM = 14;
const FIT_DURATION_MS = 250;

type Bounds = [west: number, south: number, east: number, north: number];

/**
 * MapLibre throws a native exception on out-of-range coordinates, so every
 * point is validated here before it can reach the native map.
 */
function isValidPoint(point: LatLng | null | undefined): point is LatLng {
  return (
    point != null &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    point.lat >= -90 &&
    point.lat <= 90 &&
    point.lng >= -180 &&
    point.lng <= 180
  );
}

/** [west, south, east, north] over every valid point, or null when empty. */
function computeBounds(points: LatLng[]): Bounds | null {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  let seen = 0;

  for (const point of points) {
    if (!isValidPoint(point)) continue;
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
  androidView = 'texture',
  style,
  testID = 'spargs-map',
}: SpargsMapProps) {
  const cameraRef = useRef<CameraRef>(null);
  const lastFit = useRef<string | null>(null);
  const [styleLoaded, setStyleLoaded] = useState(false);
  const [styleFailed, setStyleFailed] = useState(false);

  const validMarkers = useMemo(
    () => markers.filter((marker) => isValidPoint(marker.point)),
    [markers],
  );
  const validLines = useMemo(
    () =>
      lines
        .map((line) => ({ ...line, points: line.points.filter(isValidPoint) }))
        .filter((line) => line.points.length > 1),
    [lines],
  );

  const contentPoints = useMemo(
    () => [...validMarkers.map((marker) => marker.point), ...validLines.flatMap((line) => line.points)],
    [validMarkers, validLines],
  );
  const bounds = useMemo(() => computeBounds(contentPoints), [contentPoints]);

  const viewPadding = useMemo(
    () => ({ top: padding, right: padding, bottom: padding, left: padding }),
    [padding],
  );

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
  const fitToBounds = useCallback(() => {
    const camera = cameraRef.current;
    if (!camera || !bounds) return;

    const key = bounds.join(',');
    if (lastFit.current === key) return;

    const [west, south, east, north] = bounds;
    try {
      if (east - west < 1e-6 && north - south < 1e-6) {
        camera.easeTo({ center: [west, south], zoom: SINGLE_POINT_ZOOM, duration: FIT_DURATION_MS });
      } else {
        camera.fitBounds(bounds, { padding: viewPadding, duration: FIT_DURATION_MS });
      }
      lastFit.current = key;
    } catch (error) {
      // The native camera handle can be missing while the map is still
      // mounting; leave lastFit unset so the next ready event retries instead
      // of crashing the screen.
      if (__DEV__) console.warn('[SpargsMap] camera fit skipped:', error);
    }
  }, [bounds, viewPadding]);

  // The Map component mounts its native view (and therefore the Camera) only
  // after layout, so the first effect run sees a null ref. Re-running once the
  // style has loaded is what actually performs the initial fit.
  useEffect(() => {
    if (styleLoaded) fitToBounds();
  }, [fitToBounds, styleLoaded]);

  return (
    <View style={[styles.map, style]}>
      <MapLibreMap
        testID={testID}
        style={styles.map}
        mapStyle={mapStyle}
        androidView={androidView}
        dragPan={interactive}
        touchZoom={interactive}
        doubleTapZoom={interactive}
        doubleTapHoldZoom={interactive}
        touchRotate={interactive}
        touchPitch={interactive}
        logo={false}
        compass={false}
        onDidFinishLoadingStyle={() => {
          setStyleFailed(false);
          setStyleLoaded(true);
        }}
        onDidFailLoadingMap={() => setStyleFailed(true)}
      >
        <Camera ref={cameraRef} initialViewState={initialViewState.current} minZoom={2} maxZoom={18} />

        {validLines.map((line) => (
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
        ))}

        {validMarkers.map((marker) => (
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

      {styleFailed ? (
        <View pointerEvents="none" style={styles.errorOverlay} accessibilityRole="alert">
          <Text style={styles.errorText}>Map unavailable</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  errorText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});
