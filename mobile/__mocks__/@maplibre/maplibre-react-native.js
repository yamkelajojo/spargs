// Manual mock for @maplibre/maplibre-react-native.
//
// The package resolves native MapLibre modules at import time and has no
// native binary under jest. This mock swaps in plain View-compatible
// components so map screens stay unit-testable: every prop handed to the
// native side (lngLat, anchor, mapStyle, GeoJSON data) stays inspectable, and
// Camera exposes its imperative methods as module-level jest.fn()s
// (`__cameraMethods`) so tests can assert fits without a native ref.
//
// The export list mirrors src/index.ts of the installed v11 package; missing
// exports would surface as `undefined is not a component` in screens that use
// a surface this suite has not exercised before.

const React = require('react');
const { View } = require('react-native');

function passthrough(name) {
  return React.forwardRef(function MockMapPart(props, ref) {
    return React.createElement(
      View,
      { ...props, ref, testID: props.testID ?? name },
      props.children,
    );
  });
}

// Stable across renders/tests: a fresh jest.fn() inside useImperativeHandle
// would be replaced on every render and could never be inspected.
const cameraMethods = {
  jumpTo: jest.fn(),
  easeTo: jest.fn(),
  flyTo: jest.fn(),
  fitBounds: jest.fn(),
  zoomTo: jest.fn(),
  setStop: jest.fn(() => Promise.resolve()),
};

const Camera = React.forwardRef(function MockCamera(
  { children, ...props },
  ref,
) {
  React.useImperativeHandle(ref, () => cameraMethods, []);
  // Props (initialViewState, centerCoordinate, zoomLevel, …) stay inspectable
  // on the rendered View; the native side never receives them under jest.
  return React.createElement(
    View,
    { ...props, testID: props.testID ?? 'camera' },
    children,
  );
});

const Map = React.forwardRef(function MockMap(
  { children, onDidFinishLoadingStyle, onDidFailLoadingMap, ...props },
  ref,
) {
  // The native map reports style readiness asynchronously; firing it on mount
  // lets components that defer camera fitting until the style is ready
  // exercise that path in tests.
  React.useEffect(() => {
    if (onDidFinishLoadingStyle) onDidFinishLoadingStyle();
    // Intentionally mount-only: a real map loads its style once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return React.createElement(
    View,
    { ...props, ref, testID: props.testID ?? 'map' },
    children,
  );
});

const LocationManager = {
  getLastKnownPosition: jest.fn(() => Promise.resolve(null)),
  getCurrentPosition: jest.fn(() => Promise.resolve(null)),
  setMinDisplacement: jest.fn(),
};

const LogManager = {
  setLogLevel: jest.fn(),
};

const NetworkManager = {
  setConnected: jest.fn(),
};

const OfflineManager = {
  createPack: jest.fn(() => Promise.resolve()),
  deletePack: jest.fn(() => Promise.resolve()),
  getPacks: jest.fn(() => Promise.resolve([])),
};

const StaticMapImageManager = {
  create: jest.fn(() => Promise.resolve(null)),
};

const TransformRequestManager = {
  addCustomHeader: jest.fn(),
  removeCustomHeader: jest.fn(),
};

module.exports = {
  __esModule: true,
  // Real imperative camera methods, exposed for assertions.
  __cameraMethods: cameraMethods,
  Map,
  Camera,
  Marker: passthrough('marker'),
  GeoJSONSource: passthrough('geojson-source'),
  Layer: passthrough('layer'),
  ViewAnnotation: passthrough('view-annotation'),
  LayerAnnotation: passthrough('layer-annotation'),
  Callout: passthrough('callout'),
  UserLocation: passthrough('user-location'),
  NativeUserLocation: passthrough('native-user-location'),
  ImageSource: passthrough('image-source'),
  RasterSource: passthrough('raster-source'),
  RasterDEMSource: passthrough('raster-dem-source'),
  VectorSource: passthrough('vector-source'),
  Images: passthrough('images'),
  useCurrentPosition: jest.fn(() => null),
  LocationManager,
  LogManager,
  NetworkManager,
  OfflineManager,
  OfflinePack: function OfflinePack() {},
  StaticMapImageManager,
  TransformRequestManager,
  Animated: {
    PointAnnotation: passthrough('animated-point-annotation'),
    Marker: passthrough('animated-marker'),
  },
};
