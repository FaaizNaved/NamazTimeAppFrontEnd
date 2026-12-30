import { Directory, File, Paths } from 'expo-file-system';
import type { PrayerKey } from '@/constants/prayers';
import type { Translate } from '@/services/language';

/** Reads are counted per namaz, or for the whole day when no namaz is chosen. */
type CountSlot = PrayerKey | 'day';

/**
 * Favourite duas live entirely on the phone: one JSON file plus the images,
 * clips and recordings next to it, so everything here works offline.
 * (SecureStore, used for settings, is only meant for small values.)
 */
export interface Dua {
  id: string;
  title: string;
  /** The dua itself, e.g. the Arabic text. */
  text: string;
  /** The same dua, or its meaning, in Urdu. */
  urdu: string;
  /** Meaning, transliteration or any personal note. */
  notes: string;
  link: string;
  /** Media is stored as file names, because the app folder path can change after an update. */
  images: string[];
  clip: string | null;
  recording: string | null;
  /** Namaz after which to read it; empty means any time of the day. */
  prayers: PrayerKey[];
  /** How many times to read it each day, or after each chosen namaz. */
  target: number;
  /** Daily reminder times as 24-hour "HH:MM". */
  times: string[];
  progress: { date: string; counts: Partial<Record<CountSlot, number>> };
  createdAt: number;
}

export type DuaDraft = Omit<Dua, 'id' | 'progress' | 'createdAt'>;

type MediaField = 'image' | 'clip' | 'recording';

const DEFAULT_EXTENSION: Record<MediaField, string> = {
  image: 'jpg',
  clip: 'mp4',
  recording: 'wav',
};

const rootDir = () => new Directory(Paths.document, 'duas');
const mediaDir = () => new Directory(rootDir(), 'media');
const dataFile = () => new File(rootDir(), 'duas.json');

function ensureDirs() {
  mediaDir().create({ intermediates: true, idempotent: true });
}

/** Fills in fields that duas saved by an older version of the app do not have. */
function upgrade(
  saved: Dua & { image?: string | null; progress: { count?: number } }
): Dua {
  const { image, ...dua } = saved;
  return {
    ...dua,
    urdu: dua.urdu ?? '',
    images: dua.images ?? (image ? [image] : []),
    prayers: dua.prayers ?? [],
    progress: {
      date: dua.progress.date,
      counts: dua.progress.counts ?? { day: dua.progress.count ?? 0 },
    },
  };
}

function readAll(): Dua[] {
  const file = dataFile();
  if (!file.exists) return [];
  try {
    const parsed = JSON.parse(file.textSync());
    if (Array.isArray(parsed)) return parsed.map(upgrade);
  } catch {
    // fall through: keep the unreadable file instead of overwriting it
  }
  file.move(new File(rootDir(), `duas-unreadable-${Date.now()}.json`));
  return [];
}

function writeAll(duas: Dua[]) {
  ensureDirs();
  dataFile().write(JSON.stringify(duas));
}

const randomPart = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** True for a freshly picked file that has not been copied into the app yet. */
function isPickedFile(value: string): boolean {
  return value.startsWith('file:');
}

function importMedia(value: string, id: string, field: MediaField): string {
  if (!isPickedFile(value)) return value;
  const extension = value.match(/\.([a-z0-9]{1,5})$/i)?.[1] ?? DEFAULT_EXTENSION[field];
  const name = `${id}-${field}-${randomPart()}.${extension}`;
  new File(value).copy(new File(mediaDir(), name));
  return name;
}

/** Removes media no saved dua points to any more (replaced or deleted). */
function pruneMedia(duas: Dua[]) {
  const used = new Set(duas.flatMap((dua) => [...dua.images, dua.clip, dua.recording]));
  for (const entry of mediaDir().list()) {
    if (entry instanceof File && !used.has(entry.uri.split('/').pop() ?? '')) {
      try {
        entry.delete();
      } catch {
        // a leftover file is harmless; it is retried on the next save
      }
    }
  }
}

export function localDateKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Today's count, for one namaz or the whole day; it starts again from 0 every day. */
export function countToday(dua: Dua, prayer: PrayerKey | null): number {
  if (dua.progress.date !== localDateKey()) return 0;
  return dua.progress.counts[prayer ?? 'day'] ?? 0;
}

/** Today's progress over everything the dua asks for, or for one namaz only. */
export function progressToday(dua: Dua, prayer: PrayerKey | null): { count: number; total: number } {
  const slots = prayer ? [prayer] : dua.prayers.length > 0 ? dua.prayers : [null];
  return {
    // Extra reads after one namaz do not make up for another.
    count: slots.reduce((sum, slot) => sum + Math.min(countToday(dua, slot), dua.target), 0),
    total: dua.target * slots.length,
  };
}

/** Heading for a dua, even when the user did not type a title. */
export function duaTitle(dua: Pick<Dua, 'title' | 'text' | 'urdu'>, t: Translate): string {
  if (dua.title) return dua.title;
  const firstLine = (dua.text || dua.urdu).split('\n')[0];
  if (!firstLine) return t('My dua', 'میری دعا');
  return firstLine.length > 40 ? `${firstLine.slice(0, 40)}…` : firstLine;
}

/** Uri usable by Image / video players, for both saved and just-picked media. */
export function mediaUri(value: string): string {
  return isPickedFile(value) ? value : new File(mediaDir(), value).uri;
}

export const duaStorage = {
  /** Newest first; only the duas of one namaz when `prayer` is given. */
  list: (prayer: PrayerKey | null = null): Dua[] =>
    readAll()
      .filter((dua) => !prayer || dua.prayers.includes(prayer))
      .sort((a, b) => b.createdAt - a.createdAt),

  get: (id: string): Dua | null => readAll().find((dua) => dua.id === id) ?? null,

  /** Creates a dua, or updates the one with `existingId`. */
  save: (draft: DuaDraft, existingId?: string): Dua => {
    ensureDirs();
    const duas = readAll();
    const existing = duas.find((dua) => dua.id === existingId);
    const id = existing?.id ?? randomPart();
    const saved: Dua = {
      ...draft,
      id,
      images: draft.images.map((image) => importMedia(image, id, 'image')),
      clip: draft.clip && importMedia(draft.clip, id, 'clip'),
      recording: draft.recording && importMedia(draft.recording, id, 'recording'),
      progress: existing?.progress ?? { date: localDateKey(), counts: {} },
      createdAt: existing?.createdAt ?? Date.now(),
    };
    const next = [...duas.filter((dua) => dua.id !== id), saved];
    writeAll(next);
    pruneMedia(next);
    return saved;
  },

  setCount: (id: string, prayer: PrayerKey | null, count: number) => {
    const duas = readAll();
    const dua = duas.find((item) => item.id === id);
    if (!dua) return;
    const today = localDateKey();
    const counts = dua.progress.date === today ? dua.progress.counts : {};
    dua.progress = { date: today, counts: { ...counts, [prayer ?? 'day']: Math.max(0, count) } };
    writeAll(duas);
  },

  remove: (id: string) => {
    const next = readAll().filter((dua) => dua.id !== id);
    writeAll(next);
    pruneMedia(next);
  },
};
