import type { Translate } from '@/services/language';

export const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export type PrayerKey = (typeof PRAYER_KEYS)[number];

export const PRAYER_NAMES: Record<PrayerKey, { en: string; ur: string }> = {
  fajr: { en: 'Fajr', ur: 'فجر' },
  dhuhr: { en: 'Dhuhr', ur: 'ظہر' },
  asr: { en: 'Asr', ur: 'عصر' },
  maghrib: { en: 'Maghrib', ur: 'مغرب' },
  isha: { en: 'Isha', ur: 'عشاء' },
};

export function prayerLabel(key: PrayerKey, t: Translate): string {
  return t(PRAYER_NAMES[key].en, PRAYER_NAMES[key].ur);
}

export function isPrayerKey(value: unknown): value is PrayerKey {
  return PRAYER_KEYS.some((key) => key === value);
}
