import { create } from 'zustand';
import { Appearance } from 'react-native';
import { storage, STORAGE_KEYS } from '../lib/storage';
import type { ThemeName } from '../theme/colors';

export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemePreferenceState {
  preference: ThemePreference;
  resolved: ThemeName;
  init: () => Promise<void>;
  setPreference: (preference: ThemePreference) => Promise<void>;
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function resolveTheme(
  preference: ThemePreference,
  systemScheme: string | null | undefined,
): ThemeName {
  if (preference === 'system') {
    return systemScheme === 'dark' ? 'dark' : 'light';
  }
  return preference;
}

export const useThemePreference = create<ThemePreferenceState>((set, get) => ({
  // Dark is the product default until the shopper chooses otherwise.
  preference: 'dark',
  resolved: 'dark',

  async init() {
    const saved = await storage.get<ThemePreference>(STORAGE_KEYS.themePreference);
    const preference = isThemePreference(saved) ? saved : get().preference;
    set({ preference, resolved: resolveTheme(preference, Appearance.getColorScheme()) });

    // 'system' must keep following the OS while the app is running.
    Appearance.addChangeListener(({ colorScheme }) => {
      if (get().preference === 'system') {
        set({ resolved: resolveTheme('system', colorScheme) });
      }
    });
  },

  async setPreference(preference) {
    await storage.set(STORAGE_KEYS.themePreference, preference);
    set({ preference, resolved: resolveTheme(preference, Appearance.getColorScheme()) });
  },
}));
