import { File, Paths } from 'expo-file-system';
import type { TodayPrayerTimes } from '@/api/prayer-time-api';

/** Last downloaded prayer times, so alarms can be rebuilt without internet. */
const cacheFile = () => new File(Paths.document, 'prayer-times.json');

export function savePrayerTimes(days: TodayPrayerTimes[]) {
  try {
    cacheFile().write(JSON.stringify(days));
  } catch {
    // only a cache: the next download writes it again
  }
}

export function loadPrayerTimes(): TodayPrayerTimes[] {
  try {
    const file = cacheFile();
    const days = file.exists ? JSON.parse(file.textSync()) : [];
    return Array.isArray(days) ? days : [];
  } catch {
    return [];
  }
}
