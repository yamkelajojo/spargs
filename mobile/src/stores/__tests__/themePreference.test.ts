import { Appearance } from 'react-native';
import { resolveTheme, useThemePreference } from '../themePreference';
import { storage, STORAGE_KEYS } from '../../lib/storage';

jest.mock('../../lib/storage', () => ({
  storage: { get: jest.fn(), set: jest.fn() },
  STORAGE_KEYS: { themePreference: 'themePreference' },
}));

const mockStorage = storage as jest.Mocked<typeof storage>;

describe('themePreference', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useThemePreference.setState({ preference: 'system', resolved: 'light' });
  });

  describe('resolveTheme', () => {
    it('follows the system scheme only for the system preference', () => {
      expect(resolveTheme('system', 'dark')).toBe('dark');
      expect(resolveTheme('system', 'light')).toBe('light');
      expect(resolveTheme('system', null)).toBe('light');
    });

    it('pins explicit preferences regardless of the system scheme', () => {
      expect(resolveTheme('light', 'dark')).toBe('light');
      expect(resolveTheme('dark', 'light')).toBe('dark');
    });
  });

  it('applies a saved preference on init', async () => {
    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('light');
    mockStorage.get.mockResolvedValue('light');

    await useThemePreference.getState().init();

    expect(useThemePreference.getState().preference).toBe('light');
    expect(useThemePreference.getState().resolved).toBe('light');
  });

  it('keeps the default when nothing valid is saved', async () => {
    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('light');
    mockStorage.get.mockResolvedValue(null);

    await useThemePreference.getState().init();

    expect(useThemePreference.getState().preference).toBe('system');
    expect(useThemePreference.getState().resolved).toBe('light');
  });

  it('persists and resolves a new preference', async () => {
    jest.spyOn(Appearance, 'getColorScheme').mockReturnValue('dark');

    await useThemePreference.getState().setPreference('system');

    expect(mockStorage.set).toHaveBeenCalledWith(STORAGE_KEYS.themePreference, 'system');
    expect(useThemePreference.getState().preference).toBe('system');
    expect(useThemePreference.getState().resolved).toBe('dark');
  });
});
