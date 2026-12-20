import { withJsonOptions } from '@stadiamaps/ferrostar-core-react-native';
import {
  CourseFiltering,
  RouteDeviationTracking,
  WaypointAdvanceMode,
  WellKnownRouteProvider,
  stepAdvanceDistanceEntryAndExit,
  stepAdvanceDistanceToEndOfStep,
} from '@stadiamaps/ferrostar-uniffi-react-native';
import {
  buildUserLocation,
  makeNavigationConfig,
  makeRouteProvider,
} from '../ferrostar';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('makeNavigationConfig', () => {
  it('uses the pinned Ferrostar tuning values verbatim', () => {
    const config = makeNavigationConfig();

    expect(WaypointAdvanceMode.WaypointWithinRange).toHaveBeenCalledWith(100.0);
    expect(stepAdvanceDistanceEntryAndExit).toHaveBeenCalledWith(30, 5, 32);
    expect(stepAdvanceDistanceToEndOfStep).toHaveBeenCalledWith(10, 32);
    expect(RouteDeviationTracking.StaticThreshold).toHaveBeenCalledWith({
      minimumHorizontalAccuracy: 15,
      maxAcceptableDeviation: 50,
    });
    expect(config.snappedLocationCourseFiltering).toBe(CourseFiltering.SnapToRoute);
  });
});

describe('makeRouteProvider', () => {
  it('targets the backend passthrough endpoint under the given API base', () => {
    const provider = makeRouteProvider('http://10.0.2.2:8000/api');

    expect(WellKnownRouteProvider.Valhalla.new).toHaveBeenCalledWith({
      endpointUrl: 'http://10.0.2.2:8000/api/routing/navigation-route',
      profile: 'auto',
      optionsJson: undefined,
    });
    expect(withJsonOptions).toHaveBeenCalled();
    expect(provider.kind).toBe('adapter');
  });
});

describe('buildUserLocation', () => {
  it('maps an Expo fix onto a Ferrostar UserLocation', () => {
    const location = buildUserLocation({
      coords: { latitude: -29.9, longitude: 31.0, accuracy: 12 },
      timestamp: 1_700_000_000_000,
    } as any);

    expect(location.coordinates).toEqual({ lat: -29.9, lng: 31.0 });
    expect(location.horizontalAccuracy).toBe(12);
    expect(location.timestamp).toEqual(new Date(1_700_000_000_000));
    expect(location.courseOverGround).toBeUndefined();
    expect(location.speed).toBeUndefined();
  });

  it('falls back to zero horizontal accuracy when the fix has none', () => {
    const location = buildUserLocation({
      coords: { latitude: 1, longitude: 2, accuracy: null },
      timestamp: 0,
    } as any);

    expect(location.horizontalAccuracy).toBe(0);
  });
});
