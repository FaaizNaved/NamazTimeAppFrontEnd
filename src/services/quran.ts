export type Ayah = [arabic: string, urdu: string, english: string, para: number];
export interface Surah {
  n: number;
  name: string;
  en: string;
  meaning: string;
  ayahs: Ayah[];
}

/** One line of the reader. Ayah 0 is the bismillah that opens a surah. */
export interface ReaderRow {
  surah: Surah;
  ayah: number;
  arabic: string;
  urdu: string;
  english: string;
  /** 1 to 6236, which is how the recordings are numbered. */
  recording: number;
}

export const rowKey = (row: ReaderRow) => `${row.surah.n}:${row.ayah}`;

/** Groups of `size` ayahs that never run across surahs; 0 keeps each surah whole. The bismillah is not counted. */
export function passages(rows: ReaderRow[], size: number): ReaderRow[][] {
  const groups: ReaderRow[][] = [];
  let ayahs = 0;
  rows.forEach((row, i) => {
    const full = size === 1 || (size > 0 && ayahs === size);
    if (i === 0 || full || rows[i - 1].surah !== row.surah) {
      groups.push([]);
      ayahs = 0;
    }
    groups[groups.length - 1].push(row);
    if (row.ayah > 0) ayahs++;
  });
  return groups;
}

export const PARA_NAMES = [
  'Alif Lam Meem', 'Sayaqool', 'Tilkal Rusull', 'Lan Tana Loo', 'Wal Mohsanat', 'La Yuhibbullah',
  'Wa Iza Samiu', 'Wa Lau Annana', 'Qalal Malao', "Wa A'lamu", 'Yatazeroon', 'Wa Mamin Da\'abat',
  'Wa Ma Ubrioo', 'Rubama', 'Subhanallazi', 'Qal Alam', 'Aqtarabo', 'Qadd Aflaha', 'Wa Qalallazina',
  "A'man Khalaq", 'Utlu Ma Oohi', 'Wa Manyaqnut', 'Wa Mali', 'Faman Azlam', 'Elahe Yuruddo', "Ha'a Meem",
  'Qala Fama Khatbukum', 'Qadd Sami Allah', 'Tabarakallazi', "Amma Yatasa'aloon",
];

let surahs: Surah[] | null = null;
let firstRecording: number[] = [];

/** Loaded on first use: the whole text is a few megabytes. */
export function getSurahs(): Surah[] {
  if (!surahs) {
    surahs = require('@/data/quran.json') as Surah[];
    let next = 1;
    firstRecording = surahs.map((s) => {
      const first = next;
      next += s.ayahs.length;
      return first;
    });
  }
  return surahs;
}

function rowsOf(surah: Surah, include: (a: Ayah) => boolean): ReaderRow[] {
  const rows: ReaderRow[] = [];
  surah.ayahs.forEach((a, i) => {
    if (!include(a)) return;
    if (i === 0 && surah.n !== 1 && surah.n !== 9) {
      const [arabic, urdu, english] = getSurahs()[0].ayahs[0];
      rows.push({ surah, ayah: 0, arabic, urdu, english, recording: 1 });
    }
    rows.push({
      surah,
      ayah: i + 1,
      arabic: a[0],
      urdu: a[1],
      english: a[2],
      recording: firstRecording[surah.n - 1] + i,
    });
  });
  return rows;
}

export const getSurahRows = (n: number) => rowsOf(getSurahs()[n - 1], () => true);
export const getParaRows = (n: number) => getSurahs().flatMap((s) => rowsOf(s, (a) => a[3] === n));

let paraStarts: { surah: Surah; ayah: number }[] | null = null;
export function getParaStarts() {
  paraStarts ??= PARA_NAMES.map((_, i) => {
    const surah = getSurahs().find((s) => s.ayahs.some((a) => a[3] === i + 1))!;
    return { surah, ayah: surah.ayahs.findIndex((a) => a[3] === i + 1) + 1 };
  });
  return paraStarts;
}

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u0621-\u064a]/g, '');

/** Consonants only, so any spelling matches: "rehman" and "Ar-Rahmaan", "fatiha" and "Al-Faatiha". */
const skeleton = (s: string) => plain(s).replace(/[aeiou]/g, '').replace(/(.)\1+/g, '$1');

/** By number, Arabic name, English name or meaning: "18", "kahf", "الكهف", "cave". */
export function searchSurahs(query: string): Surah[] {
  const q = plain(query);
  if (!q) return getSurahs();
  if (/^\d+$/.test(q)) return getSurahs().filter((s) => String(s.n) === q);
  const exact = getSurahs().filter((s) => [s.en, s.meaning, s.name].some((x) => plain(x).includes(q)));
  if (exact.length) return exact;
  const loose = skeleton(q).replace(/h$/, '');
  return loose.length < 2 ? [] : getSurahs().filter((s) => skeleton(s.en).includes(loose));
}
