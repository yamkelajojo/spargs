// Manual mock for @stadiamaps/ferrostar-uniffi-react-native.
//
// The real package loads a Rust/TurboModule native library at import time,
// which is unavailable under Jest. These stubs keep navigation code
// importable in unit tests. Every export is a jest.fn so tests can assert
// usage, while enum/variant shapes mirror the real bindings closely enough
// that ordinary construction (`new WellKnownRouteProvider.Valhalla(...)`)
// does not throw.

function enumStub(values) {
  const stub = jest.fn();
  Object.assign(stub, values);
  return stub;
}

function variantStub(names) {
  const stub = jest.fn();
  stub.instanceOf = jest.fn(() => false);
  for (const name of names) {
    // Usable both as `new X.Variant(...)` and `X.Variant(...)`.
    const variant = jest.fn(function (...args) {
      return { tag: name, inner: args };
    });
    // The generated bindings also expose a static `new(inner)` factory on each
    // variant (e.g. WellKnownRouteProvider.Valhalla.new({ ... })). Mirror it so
    // production-shaped construction in lib/ferrostar.ts does not throw.
    variant.new = jest.fn((inner) => ({ tag: name, inner }));
    stub[name] = variant;
  }
  return stub;
}

module.exports = {
  __esModule: true,
  WellKnownRouteProvider: variantStub(['Valhalla', 'GraphHopper']),
  WaypointAdvanceMode: variantStub(['WaypointWithinRange', 'WaypointAlongAdvancingStep']),
  WaypointKind: enumStub({ Break: 0, Via: 1 }),
  // TripState is a generated UniFFI enum; the navigation screen compares
  // `state.tripState?.tag` against these string tags on arrival.
  TripState_Tags: enumStub({ Idle: 'Idle', Navigating: 'Navigating', Complete: 'Complete' }),
  RouteDeviationTracking: variantStub(['None', 'StaticThreshold', 'Custom']),
  CourseFiltering: enumStub({ SnapToRoute: 0, Raw: 1 }),
  stepAdvanceDistanceEntryAndExit: jest.fn(() => ({})),
  stepAdvanceDistanceToEndOfStep: jest.fn(() => ({})),
};
