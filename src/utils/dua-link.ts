import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { PRAYER_KEYS } from '@/constants/prayers';
import type { DuaDraft } from '@/services/dua-storage';

/** The parts of a dua that are words. Reminder times are not shared: they belong to each person. */
export type DuaWords = Pick<DuaDraft, 'title' | 'text' | 'urdu' | 'notes' | 'link' | 'prayers' | 'target'>;

/**
 * A plain page (see web-link/) that hands the dua to the app. Links from here are tappable in WhatsApp.
 * The dua itself is in the link after "#", which browsers never send to the website.
 */
export const SHARE_PAGE = 'https://mdazam26.github.io/dua/';

const MOST_LETTERS = 20000;
const MOST_READS = 100000;
/** A link longer than this did not come from the app. */
const LONGEST_LINK = 200000;
/** Chat apps leave out a "-" at the end of a link, so every link ends in this letter instead. */
const END = 'Z';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const binary = atob(
    text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=')
  );
  return Uint8Array.from(binary, (letter) => letter.charCodeAt(0));
}

/** Words as a short list; the web page reads the same order. */
export function packWords(dua: DuaWords): string {
  const { title, text, urdu, notes, link, prayers, target } = dua;
  return JSON.stringify([title, text, urdu, notes, link, prayers, target]);
}

/** Null when it is not a dua. It came from outside, so every part is checked. */
export function unpackWords(json: string): DuaWords | null {
  try {
    const parts: unknown = JSON.parse(json);
    if (!Array.isArray(parts)) return null;
    const [title, text, urdu, notes, link] = parts
      .slice(0, 5)
      .map((part) => (typeof part === 'string' ? part.slice(0, MOST_LETTERS) : ''));
    const prayers: unknown = parts[5];
    const target = Number(parts[6]);
    return {
      title,
      text,
      urdu,
      notes,
      link: /^https?:\/\//i.test(link) ? link : '',
      prayers: Array.isArray(prayers) ? PRAYER_KEYS.filter((key) => prayers.includes(key)) : [],
      target: Number.isInteger(target) && target >= 1 && target <= MOST_READS ? target : 1,
    };
  } catch {
    return null;
  }
}

export const hasWords = (dua: DuaWords) =>
  [dua.title, dua.text, dua.urdu, dua.notes, dua.link].some((part) => part.trim() !== '');

export function duaLink(dua: DuaWords): string {
  return `${SHARE_PAGE}#d=${toBase64Url(deflateSync(strToU8(packWords(dua)), { level: 9 }))}${END}`;
}

/** Surahs and duas that are part of the app need only their name in the link. */
export const libraryLink = (id: string) => `${SHARE_PAGE}#i=${id}`;

export type LinkContent = { dua: DuaWords } | { libraryId: string };

/** True for our web links and for the app's own address, which the web page's button uses. */
export function isDuaLink(url: string): boolean {
  return url.startsWith(SHARE_PAGE) || /^namaztimeapp:\/\/dua\/?[?#]/i.test(url);
}

export function readDuaLink(url: string): LinkContent | null {
  if (!isDuaLink(url) || url.length > LONGEST_LINK) return null;
  const libraryId = url.match(/[?#&]i=([a-z0-9-]+)/)?.[1];
  if (libraryId) return { libraryId };
  const packed = url.match(/[?#&]d=([A-Za-z0-9_-]+)Z/)?.[1];
  if (!packed) return null;
  try {
    const dua = unpackWords(strFromU8(inflateSync(fromBase64Url(packed))));
    return dua && hasWords(dua) ? { dua } : null;
  } catch {
    return null;
  }
}
