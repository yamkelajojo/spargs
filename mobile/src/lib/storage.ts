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
  ageVerified: 'cannacollective.ageVerified',
} as const;