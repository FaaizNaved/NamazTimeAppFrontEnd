import * as SecureStore from 'expo-secure-store';
import type { Language } from '@/services/language';

const KEYS = {
  LOCATION: 'namaz_location',
  NOTIFICATION_PREFS: 'namaz_notification_prefs',
  THEME_MODE: 'namaz_theme_mode',
  ADHAN_ENABLED: 'namaz_adhan_enabled',
  LANGUAGE: 'namaz_language',
};

export type ThemeMode = 'light' | 'dark' | 'system';

export interface SavedLocation {
  country: string;
  state: string;
  city: string;
  locationCode?: string;
}

export interface PrayerNotificationPrefs {
  fajr: { enabled: boolean; volume: number };
  dhuhr: { enabled: boolean; volume: number };
  asr: { enabled: boolean; volume: number };
  maghrib: { enabled: boolean; volume: number };
  isha: { enabled: boolean; volume: number };
}

const DEFAULT_PREFS: PrayerNotificationPrefs = {
  fajr: { enabled: true, volume: 100 },
  dhuhr: { enabled: true, volume: 100 },
  asr: { enabled: true, volume: 100 },
  maghrib: { enabled: true, volume: 100 },
  isha: { enabled: true, volume: 100 },
};

export const storageService = {
  saveLocation: async (location: SavedLocation): Promise<void> => {
    await SecureStore.setItemAsync(KEYS.LOCATION, JSON.stringify(location));
  },

  getLocation: async (): Promise<SavedLocation | null> => {
    const value = await SecureStore.getItemAsync(KEYS.LOCATION);
    return value ? JSON.parse(value) : null;
  },

  clearLocation: async (): Promise<void> => {
    await SecureStore.deleteItemAsync(KEYS.LOCATION);
  },

  saveNotificationPrefs: async (prefs: PrayerNotificationPrefs): Promise<void> => {
    await SecureStore.setItemAsync(KEYS.NOTIFICATION_PREFS, JSON.stringify(prefs));
  },

  getNotificationPrefs: async (): Promise<PrayerNotificationPrefs> => {
    const value = await SecureStore.getItemAsync(KEYS.NOTIFICATION_PREFS);
    return value ? JSON.parse(value) : DEFAULT_PREFS;
  },

  saveAdhanEnabled: async (enabled: boolean): Promise<void> => {
    await SecureStore.setItemAsync(KEYS.ADHAN_ENABLED, String(enabled));
  },

  /** Off until the user turns it on: many people already hear a nearby mosque. */
  getAdhanEnabled: async (): Promise<boolean> =>
    (await SecureStore.getItemAsync(KEYS.ADHAN_ENABLED)) === 'true',

  saveLanguage: async (language: Language): Promise<void> => {
    await SecureStore.setItemAsync(KEYS.LANGUAGE, language);
  },

  /** Urdu and English together until the user chooses. */
  getLanguage: (): Language => {
    try {
      const value = SecureStore.getItem(KEYS.LANGUAGE);
      return value === 'ur' || value === 'en' ? value : 'both';
    } catch {
      return 'both';
    }
  },

  saveThemeMode: async (mode: ThemeMode): Promise<void> => {
    await SecureStore.setItemAsync(KEYS.THEME_MODE, mode);
  },

  getThemeMode: async (): Promise<ThemeMode> => {
    const value = await SecureStore.getItemAsync(KEYS.THEME_MODE);
    return (value as ThemeMode) || 'light';
  },
};
