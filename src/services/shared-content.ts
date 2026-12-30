import { DuaDraft } from '@/services/dua-storage';
import { extractLink } from '@/utils/dua-format';
import { splitCaption } from '@/utils/link-reader';

/** The parts of a new dua that came from another app's Share button. */
export type SharedDua = Pick<DuaDraft, 'link' | 'text' | 'urdu' | 'notes' | 'images'>;

const ARABIC_SCRIPT = /[\u0600-\u06FF]/;
// A browser puts text the user selected in quotes before the page address.
const QUOTED = /^["“«]/;
const OUTER_QUOTES = /^["“«]+|["”»]+$/g;

/** Sorts shared text and pictures into the fields of the Add dua screen. */
export function toSharedDua(sharedText: string, images: string[]): SharedDua | null {
  const link = /https?:\/\//i.test(sharedText) ? extractLink(sharedText) : '';
  const words = (link ? sharedText.replace(link, '') : sharedText).trim();
  // Next to a link, other words are mostly "Watch this reel by ...": leave those out.
  const keepWords = !link || ARABIC_SCRIPT.test(words) || QUOTED.test(words);
  const { text, urdu, notes } = splitCaption(
    keepWords ? words.replace(OUTER_QUOTES, '') : '',
    link
  );
  if (!link && !text && !urdu && !notes && images.length === 0) return null;
  return { link, text, urdu, notes, images };
}

/** Turns a plain file path into an address that also works with spaces, "#" or "%" in the name. */
export function toFileUri(path: string): string {
  const plain = path.replace(/^file:\/\//, '');
  return `file://${plain.split('/').map(encodeURIComponent).join('/')}`;
}

// Kept here instead of in the page address, which is not made for long texts.
let latest: { key: string; dua: SharedDua } | null = null;

export function keepShared(dua: SharedDua): string {
  latest = { key: String(Date.now()), dua };
  return latest.key;
}

export function findShared(key?: string): SharedDua | null {
  return key && latest?.key === key ? latest.dua : null;
}
