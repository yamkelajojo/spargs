// Native MapLibre views require a compiled native binary and are not available in Jest.

const React = require('react');
const { View } = require('react-native');

module.exports = {
  __esModule: true,
  Map: ({ children, testID }) => React.createElement(View, { testID }, children),
  Marker: ({ children }) => React.createElement(View, null, children),
};
