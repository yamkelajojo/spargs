import { withJsonOptions, type RouteProvider } from '@stadiamaps/ferrostar-core-react-native';
import {
  CourseFiltering,
  RouteDeviationTracking,
  WaypointAdvanceMode,
  WellKnownRouteProvider,
  stepAdvanceDistanceEntryAndExit,
  stepAdvanceDistanceToEndOfStep,
  type NavigationControllerConfig,
  type UserLocation,
} from '@stadiamaps/ferrostar-uniffi-react-native';
import type { LocationObject } from 'expo-location';

/**
 * Pinned Ferrostar navigation-controller behaviour for rider deliveries.
 *
 * These values mirror the upstream Ferrostar example app. They are kept in one
 * place so the navigation screen can create the config once (stable identity)
 * and so the exact tuning is easy to audit.
 */
export function makeNavigationConfig(): NavigationControllerConfig {
  return {
    waypointAdvance: new WaypointAdvanceMode.WaypointWithinRange(100.0),
    stepAdvanceCondition: stepAdvanceDistanceEntryAndExit(30, 5, 32),
    arrivalStepAdvanceCondition: stepAdvanceDistanceToEndOfStep(10, 32),
    routeDeviationTracking: new RouteDeviationTracking.StaticThreshold({
      minimumHorizontalAccuracy: 15,
      maxAcceptableDeviation: 50,
    }),
    snappedLocationCourseFiltering: CourseFiltering.SnapToRoute,
  };
}

/**
 * Route provider backed by the app's backend passthrough at
 * `<apiBaseUrl>/routing/navigation-route`. The backend forwards the request
 * verbatim to Valhalla, so the well-known Valhalla adapter is the right fit.
 */
export function makeRouteProvider(apiBaseUrl: string): RouteProvider {
  return {
    kind: 'adapter' as const,
    provider: withJsonOptions(
      WellKnownRouteProvider.Valhalla.new({
        endpointUrl: `${apiBaseUrl}/routing/navigation-route`,
        profile: 'auto',
        optionsJson: undefined,
      }),
    ),
  };
}

/**
 * Map an Expo `getCurrentPositionAsync` / watch fix onto Ferrostar's
 * `UserLocation`. Speed and course-over-ground are intentionally left unset —
 * we do not request them from the platform. The `as unknown as` cast matches
 * the upstream example, where the generated UniFFI record is nominal.
 */
export function buildUserLocation(position: LocationObject): UserLocation {
  return {
    coordinates: {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    },
    horizontalAccuracy: position.coords.accuracy ?? 0,
    courseOverGround: undefined,
    speed: undefined,
    timestamp: new Date(position.timestamp),
  } as unknown as UserLocation;
}
