// Manual mock for @maplibre/maplibre-react-native.
//
// The package resolves native MapLibre modules at import time and has no
// native binary under jest. This mock swaps in plain View-compatible
// components so map screens stay unit-testable: every prop handed to the
// native side (lngLat, anchor, mapStyle, GeoJSON data) stays inspectable, and
// Camera exposes its imperative methods as jest.fn()s.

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

const Camera = React.forwardRef(function MockCamera(props, ref) {
  React.useImperativeHandle(ref, () => ({
    jumpTo: jest.fn(),
    easeTo: jest.fn(),
    flyTo: jest.fn(),
    fitBounds: jest.fn(),
    zoomTo: jest.fn(),
    setStop: jest.fn(() => Promise.resolve()),
  }));
  return React.createElement(View, { ...props, testID: props.testID ?? 'camera' });
});

module.exports = {
  __esModule: true,
  Map: passthrough('map'),
  Camera,
  Marker: passthrough('marker'),
  GeoJSONSource: passthrough('geojson-source'),
  Layer: passthrough('layer'),
  ViewAnnotation: passthrough('view-annotation'),
  Callout: passthrough('callout'),
  UserLocation: passthrough('user-location'),
  Images: passthrough('images'),
};
