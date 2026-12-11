// Manual mock for expo-keep-awake. The real module resolves the ExpoKeepAwake
// native module on import; under jest the no-op hook keeps navigation screens
// renderable without a native runtime.

module.exports = {
  __esModule: true,
  useKeepAwake: () => {},
  activateKeepAwake: jest.fn(),
  activateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  deactivateKeepAwake: jest.fn(),
  deactivateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
};
