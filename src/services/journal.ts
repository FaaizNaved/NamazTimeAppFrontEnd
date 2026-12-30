import { useSyncExternalStore } from 'react';
import { File, Paths } from 'expo-file-system';
import type { PrayerKey } from '@/services/prayer-times';

/** Hanafis make up a missed Witr too, so it is counted with the five. */
export type QazaKey = PrayerKey | 'witr';
export const QAZA_KEYS: QazaKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'];

interface Journal {
  /** Prayers marked as prayed, by day ("2026-12-24"). */
  prayed: Record<string, PrayerKey[]>;
  /** Days without namaz for a valid reason (menstruation): they do not break the streak. */
  excused: string[];
  qaza: Partial<Record<QazaKey, number>>;
  /** Days whose missed prayers were already added to the qaza count. */
  counted: string[];
  tasbih: { day: string; today: number; total: number };
  lastHeard?: { href: string; label: string };
}

const EMPTY: Journal = {
  prayed: {},
  excused: [],
  qaza: {},
  counted: [],
  tasbih: { day: '', today: 0, total: 0 },
};

const file = () => new File(Paths.document, 'journal.json');
const unfinished = () => new File(Paths.document, 'journal.tmp');
let journal: Journal | null = null;
const listeners = new Set<() => void>();

function read(): Journal {
  try {
    // The phone died between removing the old log and moving the new one in.
    if (!file().exists && unfinished().exists) unfinished().move(file());
    if (file().exists) return { ...EMPTY, ...JSON.parse(file().textSync()) };
  } catch {
    // Unreadable: keep it aside so nothing the user logged is overwritten.
    file().move(new File(Paths.document, `journal-broken-${Date.now()}.json`));
  }
  return EMPTY;
}

export const getJournal = () => (journal ??= read());

export function updateJournal(change: (j: Journal) => Partial<Journal>) {
  const now = getJournal();
  journal = { ...now, ...change(now) };
  // Written aside and moved, so a phone that dies half way does not lose the log.
  const next = unfinished();
  if (next.exists) next.delete();
  next.create();
  next.write(JSON.stringify(journal));
  if (file().exists) file().delete();
  next.move(file());
  listeners.forEach((l) => l());
}

export function useJournal(): Journal {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getJournal
  );
}

export const hasPrayed = (day: string, prayer: PrayerKey) => !!getJournal().prayed[day]?.includes(prayer);

/** Days in a row with all five prayers, up to today (or yesterday while today is not complete). `days` is newest first. */
export function countStreak(days: string[], { prayed, excused }: Pick<Journal, 'prayed' | 'excused'>): number {
  let streak = 0;
  for (const [i, day] of days.entries()) {
    if (prayed[day]?.length === 5) streak++;
    else if (i > 0 && !excused.includes(day)) break;
  }
  return streak;
}
