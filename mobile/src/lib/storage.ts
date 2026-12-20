import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
  async get<T>(key: string): Promise<T | null> {
    const raw = await AsyncStorage.getItem(key);
    if (raw == null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  },

  async remove(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
  },
};

export const STORAGE_KEYS = {
  cart: 'cannacollective.cart',
  onboardingSeen: 'cannacollective.onboarding.seen',
  deliveryStore: 'cannacollective.deliveryStore',
  recentSearches: 'cannacollective.search.recent',
  session: 'cannacollective.session',
  apiBaseUrl: 'cannacollective.api.baseUrl',
  themePreference: 'cannacollective.themePreference',
} as const;

/**
 * Keys written by older app versions. They are read as a fallback so existing
 * carts survive a change to the canonical key, then rewritten under the new
 * key on the next persist.
 */
export const LEGACY_STORAGE_KEYS = {
  cart: 'cannacollective-cart',
} as const;

/**
 * Read `key`, falling back to `legacyKey` when the canonical key has no value
 * yet. Keeps a persisted store's data across a key migration.
 */
export async function getWithLegacyFallback(
  key: string,
  legacyKey: string,
): Promise<string | null> {
  const current = await AsyncStorage.getItem(key);
  if (current != null) return current;
  return AsyncStorage.getItem(legacyKey);
}