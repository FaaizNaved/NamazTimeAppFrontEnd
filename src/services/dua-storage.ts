import { Directory, File, Paths } from 'expo-file-system';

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
  /** Meaning, transliteration or any personal note. */
  notes: string;
  link: string;
  /** Media is stored as file names, because the app folder path can change after an update. */
  image: string | null;
  clip: string | null;
  recording: string | null;
  /** How many times to read it each day. */
  target: number;
  /** Daily reminder times as 24-hour "HH:MM". */
  times: string[];
  progress: { date: string; count: number };
  createdAt: number;
}

export type DuaDraft = Omit<Dua, 'id' | 'progress' | 'createdAt'>;

type MediaField = 'image' | 'clip' | 'recording';

const MEDIA_FIELDS: MediaField[] = ['image', 'clip', 'recording'];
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

function readAll(): Dua[] {
  const file = dataFile();
  if (!file.exists) return [];
  try {
    const parsed = JSON.parse(file.textSync());
    if (Array.isArray(parsed)) return parsed;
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

/** True for a freshly picked file that has not been copied into the app yet. */
function isPickedFile(value: string): boolean {
  return value.startsWith('file:');
}

function importMedia(value: string | null, id: string, field: MediaField): string | null {
  if (!value || !isPickedFile(value)) return value;
  const extension = value.match(/\.([a-z0-9]{1,5})$/i)?.[1] ?? DEFAULT_EXTENSION[field];
  const name = `${id}-${field}-${Date.now()}.${extension}`;
  new File(value).copy(new File(mediaDir(), name));
  return name;
}

/** Removes media no saved dua points to any more (replaced or deleted). */
function pruneMedia(duas: Dua[]) {
  const used = new Set(duas.flatMap((dua) => MEDIA_FIELDS.map((field) => dua[field])));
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

/** Today's count; it starts again from 0 every day. */
export function countToday(dua: Dua): number {
  return dua.progress.date === localDateKey() ? dua.progress.count : 0;
}

/** Heading for a dua, even when the user did not type a title. */
export function duaTitle(dua: Pick<Dua, 'title' | 'text'>): string {
  if (dua.title) return dua.title;
  const firstLine = dua.text.split('\n')[0];
  if (!firstLine) return 'My dua';
  return firstLine.length > 40 ? `${firstLine.slice(0, 40)}…` : firstLine;
}

/** Uri usable by Image / video players, for both saved and just-picked media. */
export function mediaUri(value: string): string {
  return isPickedFile(value) ? value : new File(mediaDir(), value).uri;
}

export const duaStorage = {
  /** Newest first. */
  list: (): Dua[] => readAll().sort((a, b) => b.createdAt - a.createdAt),

  get: (id: string): Dua | null => readAll().find((dua) => dua.id === id) ?? null,

  /** Creates a dua, or updates the one with `existingId`. */
  save: (draft: DuaDraft, existingId?: string): Dua => {
    ensureDirs();
    const duas = readAll();
    const existing = duas.find((dua) => dua.id === existingId);
    const id = existing?.id ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    const saved: Dua = {
      ...draft,
      id,
      image: importMedia(draft.image, id, 'image'),
      clip: importMedia(draft.clip, id, 'clip'),
      recording: importMedia(draft.recording, id, 'recording'),
      progress: existing?.progress ?? { date: localDateKey(), count: 0 },
      createdAt: existing?.createdAt ?? Date.now(),
    };
    const next = [...duas.filter((dua) => dua.id !== id), saved];
    writeAll(next);
    pruneMedia(next);
    return saved;
  },

  setCount: (id: string, count: number): Dua | null => {
    const duas = readAll();
    const dua = duas.find((item) => item.id === id);
    if (!dua) return null;
    dua.progress = { date: localDateKey(), count: Math.max(0, count) };
    writeAll(duas);
    return dua;
  },

  remove: (id: string) => {
    const next = readAll().filter((dua) => dua.id !== id);
    writeAll(next);
    pruneMedia(next);
  },
};
