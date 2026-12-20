// Manual mock for @stadiamaps/ferrostar-maplibre-react-native.
//
// Swap the native map and camera surface for plain React Native stubs in Jest.

const React = require('react');
const { View } = require('react-native');

function componentStub(testID) {
  return jest.fn(({ children }) =>
    React.createElement(View, { testID }, children),
  );
}

const cameraContext = React.createContext({
  cameraChange: jest.fn(),
  cameraMode: 'following',
  muted: false,
  overview: jest.fn(),
  recenter: jest.fn(),
  toggleMuted: jest.fn(),
  zoomIn: jest.fn(),
  zoomOut: jest.fn(),
});

module.exports = {
  __esModule: true,
  BorderedPolyline: componentStub('bordered-polyline'),
  LocalizedDistanceFormatter: () => ({ format: (distance) => `${distance} m` }),
  LocalizedDurationFormatter: () => ({ format: (duration) => `${duration} s` }),
  ManeuverImage: () => null,
  NavigationMap: componentStub('navigation-map'),
  NavigationCamera: () => null,
  NavigationPuck: () => null,
  // The real CameraProvider lives here; mirror the core mock's stub so both
  // import paths are covered.
  CameraProvider: componentStub('camera-provider'),
  getIcon: () => null,
  useCamera: () => React.useContext(cameraContext),
};
