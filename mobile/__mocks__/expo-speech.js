// Manual mock for expo-speech. Speech synthesis has no native audio session
// under Jest; these stubs keep voice-guidance code importable and assertable.

module.exports = {
  speak: jest.fn(),
  stop: jest.fn(),
  isSpeakingAsync: jest.fn(() => Promise.resolve(false)),
};
