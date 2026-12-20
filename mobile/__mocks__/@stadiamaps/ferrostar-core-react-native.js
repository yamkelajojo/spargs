// Manual mock for @stadiamaps/ferrostar-core-react-native.
//
// FerrostarCore talks to native modules on construction; the jest.fn stubs
// below keep navigation screens importable and renderable under Jest.

const React = require('react');
const { View } = require('react-native');

function providerStub(testID) {
  return jest.fn(({ children }) =>
    React.createElement(View, { testID }, children),
  );
}

const mockCore = {
  getRoutes: jest.fn(() => Promise.resolve([])),
  startNavigation: jest.fn(),
  stopNavigation: jest.fn(),
  addStateListener: jest.fn(() => 1),
  removeStateListener: jest.fn(),
  advanceToNextStep: jest.fn(),
  handleMuted: jest.fn(),
};

module.exports = {
  __esModule: true,
  FerrostarProvider: providerStub('ferrostar-provider'),
  // CameraProvider is re-exported by the maplibre package in the real SDK;
  // it is stubbed here too so either import path is safe in tests.
  CameraProvider: providerStub('camera-provider'),
  useFerrostar: jest.fn(() => mockCore),
  useNavigationState: jest.fn(() => ({
    currentStepRoadName: undefined,
    progress: undefined,
    remainingSteps: [],
    visualInstruction: undefined,
  })),
  ManualLocationProvider: jest.fn(function ManualLocationProvider() {
    return {
      subscribe: jest.fn(() => ({ unsubscribe: jest.fn() })),
      getSnapshot: jest.fn(() => ({})),
      updateLocation: jest.fn(),
      updateHeading: jest.fn(),
    };
  }),
  withJsonOptions: jest.fn((provider) => provider),
};
