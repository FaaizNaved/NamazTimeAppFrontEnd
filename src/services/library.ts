import data from '@/data/library.json';

/** Famous surahs, ayat, duas and the six kalmas. They are part of the app itself, so they open without internet. */
export interface LibraryVerse {
  /** Verse number in the surah; a dua from hadith has none. */
  number?: number;
  arabic: string;
  urdu: string;
  english: string;
}

export interface LibraryItem {
  id: string;
  /** English and Urdu. */
  title: string[];
  source: string[];
  /** Whether Bismillah is written above the first verse. */
  bismillah: boolean;
  verses: LibraryVerse[];
}

export const BISMILLAH = data.bismillah.arabic;
export const SURAHS: LibraryItem[] = data.surahs;
export const AYAT: LibraryItem[] = data.ayat;
export const FAMOUS_DUAS: LibraryItem[] = data.duas;
export const KALMAS: LibraryItem[] = data.kalmas;

export function findLibraryItem(id: string | undefined): LibraryItem | null {
  return [...SURAHS, ...AYAT, ...FAMOUS_DUAS, ...KALMAS].find((item) => item.id === id) ?? null;
}

const verseLine = (text: string, number?: number) => (number ? `${text} (${number})` : text);

/** The item as words for one of the user's own duas. */
export function toDuaWords(item: LibraryItem) {
  return {
    title: item.title.join(' · '),
    text: [
      ...(item.bismillah ? [BISMILLAH] : []),
      ...item.verses.map((verse) => verseLine(verse.arabic, verse.number)),
    ].join('\n'),
    urdu: item.verses.map((verse) => verseLine(verse.urdu, verse.number)).join('\n'),
    notes: item.verses.map((verse) => verseLine(verse.english, verse.number)).join('\n'),
  };
}
