import type { Translate } from '@/services/language';

/** Umm al-Qura months from 1 Muharram 1446 (days since 1970) to the end of 1499: "1" is a 30-day month, "0" 29 days. */
const FIRST_DAY = 19911;
const FIRST_YEAR = 1446;
const LONG_MONTHS =
  '011101100100101110101010010110110101001010110110101001010110111001001101101100100101101101010010101101101010' +
  '010110101101001010101110100100101111010010010111011001001011011010100101011010101100101011010110010101011101' +
  '010010011101101001001101110100010110110110010101010110101010010110110101001011011010100101011011010010101101' +
  '010110010101011011001010011011100100101011101010010011110101001010110110100101010110101010101010101101010100' +
  '101111010010010111011001001011101010100101101101010010101101101010010101101101001010101110100101010110110010' +
  '100110110101010011010110101010010111010101000111011010010011011101001001101101010101010101101010101001101011';

export const HIJRI_MONTHS = [
  'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Thaniyah',
  'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qa'dah", 'Dhu al-Hijjah',
];
const HIJRI_MONTHS_URDU = [
  'محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی', 'جمادی الاولیٰ', 'جمادی الثانیہ',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ',
];
export const RAMADAN = 9;

const STARTS = [FIRST_DAY];
for (const long of LONG_MONTHS) STARTS.push(STARTS[STARTS.length - 1] + 29 + Number(long));

export interface HijriDate {
  year: number;
  /** 1 to 12 */
  month: number;
  day: number;
}

/** The calendar day of a date, as days since 1970. Uses the date's own year, month and day, not UTC. */
export const dayNumber = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const dayFromNumber = (n: number) => {
  const d = new Date(n * 864e5);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12);
};

/** `adjust` is how many days the local moon sighting is from Umm al-Qura: -1 when the month starts a day later. */
export function toHijri(day: number, adjust = 0): HijriDate | null {
  const d = day + adjust;
  const i = STARTS.findIndex((s, n) => d >= s && d < STARTS[n + 1]);
  if (i < 0) return null;
  return { year: FIRST_YEAR + Math.floor(i / 12), month: (i % 12) + 1, day: d - STARTS[i] + 1 };
}

export function fromHijri({ year, month, day }: HijriDate, adjust = 0): number {
  return STARTS[(year - FIRST_YEAR) * 12 + month - 1] + day - 1 - adjust;
}

export function hijriMonthLength(year: number, month: number): number {
  return 29 + Number(LONG_MONTHS[(year - FIRST_YEAR) * 12 + month - 1]);
}

/** The Indian subcontinent usually sights the moon a day after Saudi Arabia. */
export const defaultHijriAdjust = (countryCode?: string) =>
  ['IN', 'PK', 'BD'].includes(countryCode ?? '') ? -1 : 0;

export const formatHijri = (h: HijriDate, t: Translate) =>
  t(
    `${h.day} ${HIJRI_MONTHS[h.month - 1]} ${h.year}`,
    `${h.day} ${HIJRI_MONTHS_URDU[h.month - 1]} ${h.year}`
  );

const EVENTS: [month: number, day: number, name: [english: string, urdu: string]][] = [
  [1, 1, ['Islamic New Year', 'اسلامی نیا سال']],
  [1, 10, ['Day of Ashura (Sunnah fast, with the 9th or 11th)', 'یومِ عاشورہ (9 یا 11 کے ساتھ سنت روزہ)']],
  [3, 12, ["12 Rabi' al-Awwal", '12 ربیع الاول']],
  [7, 27, ['27 Rajab', '27 رجب']],
  [8, 15, ["15 Sha'ban", '15 شعبان']],
  [9, 1, ['Ramadan begins', 'رمضان کا آغاز']],
  [9, 21, ['Last ten nights: seek Laylat al-Qadr', 'آخری دس راتیں: لیلۃ القدر تلاش کریں']],
  [10, 1, ['Eid al-Fitr', 'عید الفطر']],
  [12, 1, ['First ten days of Dhu al-Hijjah', 'ذوالحجہ کے پہلے دس دن']],
  [12, 9, ['Day of Arafah (Sunnah fast)', 'یومِ عرفہ (سنت روزہ)']],
  [12, 10, ['Eid al-Adha', 'عید الاضحیٰ']],
];

/** The next year of Islamic dates, soonest first, with the coming white days (13 to 15) fast. */
export function upcomingEvents(today: number, adjust: number): { name: [english: string, urdu: string]; day: number }[] {
  const now = toHijri(today, adjust);
  if (!now) return [];
  const events = [now.year, now.year + 1].flatMap((year) =>
    EVENTS.map(([month, day, name]) => ({ name, day: fromHijri({ year, month, day }, adjust) }))
  );
  const nextMonth = now.month === 12 ? { year: now.year + 1, month: 1 } : { year: now.year, month: now.month + 1 };
  const white = [{ year: now.year, month: now.month }, nextMonth]
    // Fasting is not allowed on 13 Dhu al-Hijjah, and all of Ramadan is fasted.
    .filter((m) => m.month !== 12 && m.month !== RAMADAN)
    .map((m) => ({
      name: ['White days: Sunnah fasts on the 13th, 14th and 15th', 'ایامِ بیض: 13، 14 اور 15 کے سنت روزے'] as [string, string],
      day: fromHijri({ ...m, day: 13 }, adjust),
    }))
    .find((e) => e.day >= today);
  return [...events, ...(white ? [white] : [])]
    .filter((e) => e.day >= today && e.day < today + 355)
    .sort((a, b) => a.day - b.day);
}
