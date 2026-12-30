import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
} from 'adhan';
import { dayNumber, RAMADAN, toHijri } from '@/services/hijri';
import type { AppSettings, SavedLocation } from '@/services/storage-service';

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const PRAYER_KEYS: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export type DayTimes = Record<PrayerKey, Date> & { sunrise: Date; dateKey: string; isFriday: boolean };

/** The authority each country follows. Anything else falls back to the Muslim World League. */
function methodFor(countryCode: string | undefined, ramadan: boolean): CalculationParameters {
  switch (countryCode) {
    case 'IN':
    case 'PK':
    case 'BD':
      return CalculationMethod.Karachi();
    case 'SA': {
      const params = CalculationMethod.UmmAlQura();
      if (ramadan) params.ishaInterval = 120; // Umm al-Qura moves Isha from 90 to 120 minutes in Ramadan
      return params;
    }
    case 'AE':
      return CalculationMethod.Dubai();
    case 'QA':
      return CalculationMethod.Qatar();
    case 'KW':
      return CalculationMethod.Kuwait();
    case 'BH':
      return new CalculationParameters('Other', 19.5, 0, 90);
    case 'OM':
      return new CalculationParameters('Other', 18, 18);
    default:
      return CalculationMethod.MuslimWorldLeague();
  }
}

export function defaultMadhab(countryCode?: string): 'hanafi' | 'shafi' {
  return ['IN', 'PK', 'BD'].includes(countryCode ?? '') ? 'hanafi' : 'shafi';
}

function partsIn(tz: string, date: Date): Record<string, string> {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.map((p) => [p.type, p.value]));
}

function isRamadan(date: Date): boolean {
  return toHijri(dayNumber(date))?.month === RAMADAN;
}

export const dateKeyOf = (day: Date) => `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;

/** Prayer times for `days` days, starting with today at the location. Runs on the phone, no internet. */
export function getPrayerTimes(
  location: SavedLocation,
  settings: AppSettings,
  days = 1,
  now = new Date()
): DayTimes[] {
  const today = todayAt(location.tz, now);
  const coordinates = new Coordinates(location.lat, location.lon);
  const madhab = settings.asrMadhab ?? defaultMadhab(location.countryCode);

  return Array.from({ length: days }, (_, i) => {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, 12);
    const params = methodFor(location.countryCode, isRamadan(day));
    params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
    for (const key of PRAYER_KEYS) params.adjustments[key] = settings.adjust?.[key] ?? 0;
    const t = new PrayerTimes(coordinates, day, params);
    return {
      fajr: t.fajr,
      sunrise: t.sunrise,
      dhuhr: t.dhuhr,
      asr: t.asr,
      maghrib: t.maghrib,
      isha: t.isha,
      dateKey: dateKeyOf(day),
      isFriday: day.getDay() === 5,
    };
  });
}

export function getNextPrayer(
  location: SavedLocation,
  settings: AppSettings,
  now = new Date()
): { key: PrayerKey; at: Date } {
  const upcoming = getPrayerTimes(location, settings, 2, now).flatMap((day) =>
    PRAYER_KEYS.map((key) => ({ key, at: day[key] }))
  );
  return upcoming.find((p) => p.at > now) ?? upcoming[upcoming.length - 1];
}

/** Today at the location, as a local date at noon. */
export function todayAt(tz: string, now = new Date()): Date {
  const p = partsIn(tz, now);
  return new Date(+p.year, +p.month - 1, +p.day, 12);
}

/** Jumu'ah start: the user's masjid time ("13:30"), or Dhuhr when they have not set one. */
export function getJumuahTime(day: DayTimes, settings: AppSettings, tz: string): Date {
  if (!settings.jumuahTime) return day.dhuhr;
  const [h, m] = settings.jumuahTime.split(':').map(Number);
  const dhuhr = partsIn(tz, day.dhuhr);
  const diff = h * 60 + m - (+dhuhr.hour * 60 + +dhuhr.minute);
  return new Date(day.dhuhr.getTime() + diff * 60_000);
}

export function formatTime(date: Date, tz: string): string {
  return date.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
}

/** Degrees clockwise from true north to the Ka'bah. */
export function getQiblaBearing(location: Pick<SavedLocation, 'lat' | 'lon'>): number {
  return Qibla(new Coordinates(location.lat, location.lon));
}
