import * as SecureStore from 'expo-secure-store';
import type { Language } from '@/services/language';

const KEYS = {
  LOCATION: 'namaz_location',
  NOTIFICATION_PREFS: 'namaz_notification_prefs',
  THEME_MODE: 'namaz_theme_mode',
  SETTINGS: 'namaz_settings',
  ADHAN_ENABLED: 'namaz_adhan_enabled',
  LANGUAGE: 'namaz_language',
  THEME_NAME: 'namaz_theme_name',
  MENU_SIDE: 'namaz_menu_side',
  VOICE_LANGUAGE: 'namaz_voice_language',
};

export type ThemeMode = 'light' | 'dark' | 'system';

export interface SavedLocation {
  country: string;
  state: string;
  city: string;
  /** ISO code; decides the calculation method. */
  countryCode?: string;
  lat: number;
  lon: number;
  tz: string;
  /** Set from GPS: follows the phone. */
  auto?: boolean;
}

export type TranslationLanguage = 'ur' | 'en' | 'none';

export interface AppSettings {
  /** Unset: the usual one for the country. */
  asrMadhab?: 'hanafi' | 'shafi';
  /** Jumu'ah at the user's masjid, "13:30". Unset: Dhuhr. */
  jumuahTime?: string;
  jumuahReminder: boolean;
  translation: TranslationLanguage;
  /** The translation is heard after this many ayahs; 0 is after the whole surah. */
  translateEvery: 0 | 1 | 5;
  /** How many times each passage is recited before its translation, for learning by heart. */
  repeat: 1 | 3 | 5;
  /** Minutes added to a prayer time, to match the user's masjid. */
  adjust: Partial<Record<keyof PrayerNotificationPrefs, number>>;
  /** Asks "Have you prayed?" before a prayer's time ends, unless it is marked as prayed. */
  prayedReminder: boolean;
  /** Unset: the usual one for the country. */
  hijriAdjust?: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  jumuahReminder: true,
  translation: 'ur',
  translateEvery: 1,
  repeat: 1,
  adjust: {},
  prayedReminder: true,
};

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
    const location = value ? JSON.parse(value) : null;
    // Locations saved by v1.0 have no coordinates: ask again.
    return typeof location?.lat === 'number' ? location : null;
  },

  getSettings: async (): Promise<AppSettings> => {
    const value = await SecureStore.getItemAsync(KEYS.SETTINGS);
    return { ...DEFAULT_SETTINGS, ...(value ? JSON.parse(value) : {}) };
  },

  saveSettings: async (changes: Partial<AppSettings>): Promise<AppSettings> => {
    const next = { ...(await storageService.getSettings()), ...changes };
    await SecureStore.setItemAsync(KEYS.SETTINGS, JSON.stringify(next));
    return next;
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

  /** These choices are read at once, so the app never opens with the wrong one first. */
  getChoice: (key: 'THEME_NAME' | 'MENU_SIDE' | 'VOICE_LANGUAGE'): string | null => {
    try {
      return SecureStore.getItem(KEYS[key]);
    } catch {
      return null;
    }
  },

  saveChoice: async (key: 'THEME_NAME' | 'MENU_SIDE' | 'VOICE_LANGUAGE', value: string): Promise<void> => {
    await SecureStore.setItemAsync(KEYS[key], value);
  },

  saveThemeMode: async (mode: ThemeMode): Promise<void> => {
    await SecureStore.setItemAsync(KEYS.THEME_MODE, mode);
  },

  getThemeMode: async (): Promise<ThemeMode> => {
    const value = await SecureStore.getItemAsync(KEYS.THEME_MODE);
    return (value as ThemeMode) || 'light';
  },
};
