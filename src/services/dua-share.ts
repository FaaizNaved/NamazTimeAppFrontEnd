import { Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { copyAsync } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { strFromU8, strToU8, unzipSync, type Zippable, zipSync } from 'fflate';
import { Dua, DuaDraft, duaStorage, duaTitle, mediaUri } from '@/services/dua-storage';
import { getTranslate } from '@/services/language';
import { LibraryItem } from '@/services/library';
import { duaLink, DuaWords, hasWords, libraryLink, packWords, readDuaLink, unpackWords } from '@/utils/dua-link';

/**
 * Sends a dua to other people and adds the ones they send. There is no server:
 * words travel inside the link, pictures and sound in a ".dua" file (a zip).
 */

const MB = 1024 * 1024;
/** Everything is held in memory while the file is made, so long videos stay behind. */
const MOST_MEDIA = 40 * MB;
const WORDS_FILE = 'dua.json';
const MEDIA_FILE = /^(image|clip|recording)-(\d{1,3})\.([a-z0-9]{1,5})$/;
const FILE_TYPE = 'application/octet-stream';

export const hasMedia = (dua: Dua) => dua.images.length > 0 || !!dua.clip || !!dua.recording;
export { hasWords };

async function shareText(parts: string[], link: string) {
  const t = getTranslate();
  const invite = t('Tap to open it in the Namaz Time app:', 'نماز ٹائم ایپ میں کھولنے کے لیے دبائیں:');
  // Kept whole on its own line, so chat apps make all of it tappable.
  await Share.share({ message: [...parts.filter(Boolean), `${invite}\n${link}`].join('\n\n') });
}

export async function shareDuaLink(dua: Dua) {
  await shareText([dua.title && `*${dua.title}*`, dua.text, dua.urdu, dua.notes], duaLink(dua));
}

export async function shareLibraryItem(item: LibraryItem) {
  // A long surah would fill the chat; its name is enough.
  const words = item.verses.length > 3 ? [] : item.verses.flatMap((v) => [v.arabic, v.urdu, v.english]);
  await shareText([`*${item.title.join(' · ')}*`, ...words], libraryLink(item.id));
}

const extensionOf = (name: string) => name.match(/\.([a-z0-9]{1,5})$/i)?.[1].toLowerCase() ?? 'bin';

/** Shares the dua with its pictures, video and sound. False when something was too big to go along. */
export async function shareDuaFile(dua: Dua): Promise<boolean> {
  const entries: Zippable = { [WORDS_FILE]: strToU8(packWords(dua)) };
  let room = MOST_MEDIA;
  let complete = true;
  const add = (kind: string, index: number, name: string) => {
    const file = new File(mediaUri(name));
    if (!file.exists) return;
    if (file.size > room) {
      complete = false;
      return;
    }
    room -= file.size;
    // Pictures and sound are already compressed.
    entries[`${kind}-${index}.${extensionOf(name)}`] = [file.bytesSync(), { level: 0 }];
  };
  dua.images.forEach((name, index) => add('image', index, name));
  if (dua.recording) add('recording', 0, dua.recording);
  if (dua.clip) add('clip', 0, dua.clip);

  const name = duaTitle(dua, (english) => english).replace(/[^\p{L}\p{M}\p{N} -]/gu, '').trim() || 'dua';
  const file = new File(Paths.cache, `${name}.dua`);
  if (file.exists) file.delete();
  file.write(zipSync(entries));
  await Sharing.shareAsync(file.uri, { mimeType: FILE_TYPE, dialogTitle: name });
  return complete;
}

// ---------------------------------------------------------------------------

export type Received = { duaId: string; isNew: boolean } | { libraryId: string } | null;

/** Adds a dua once, also when its link is opened again. */
function addDua(words: DuaWords, media: Pick<DuaDraft, 'images' | 'clip' | 'recording'>): Received {
  const same = duaStorage.list().find(
    (dua) =>
      packWords({ ...dua, prayers: [], target: 1 }) === packWords({ ...words, prayers: [], target: 1 }) &&
      dua.images.length === media.images.length &&
      !dua.clip === !media.clip &&
      !dua.recording === !media.recording
  );
  if (same) return { duaId: same.id, isNew: false };
  return { duaId: duaStorage.save({ ...words, ...media, times: [] }).id, isNew: true };
}

function readDuaFile(file: File): Received {
  if (file.size > MOST_MEDIA + MB) return null;
  let total = 0;
  const entries = unzipSync(file.bytesSync(), {
    // Only what the app itself puts in, and never more than fits in memory.
    filter: ({ name, originalSize }) => {
      total += originalSize;
      return total <= MOST_MEDIA + MB && (name === WORDS_FILE || MEDIA_FILE.test(name));
    },
  });
  const words = entries[WORDS_FILE] && unpackWords(strFromU8(entries[WORDS_FILE]));
  if (!words) return null;

  const saved: File[] = [];
  const media: Pick<DuaDraft, 'images' | 'clip' | 'recording'> = { images: [], clip: null, recording: null };
  try {
    const names = Object.keys(entries).filter((name) => MEDIA_FILE.test(name));
    const place = (name: string) => Number(name.match(MEDIA_FILE)![2]);
    for (const name of names.sort((a, b) => place(a) - place(b))) {
      const copy = new File(Paths.cache, `received-${Date.now()}-${name}`);
      copy.write(entries[name]);
      saved.push(copy);
      if (name.startsWith('image')) media.images.push(copy.uri);
      else if (name.startsWith('clip')) media.clip = copy.uri;
      else media.recording = copy.uri;
    }
    if (!hasWords(words) && names.length === 0) return null;
    return addDua(words, media);
  } finally {
    // The dua has its own copies now.
    for (const copy of saved) copy.delete();
  }
}

/** Adds the dua from a link or a ".dua" file that was opened. Null when there is no dua in it. */
export async function receive(uri: string): Promise<Received> {
  const content = readDuaLink(uri);
  if (content) return 'dua' in content ? addDua(content.dua, { images: [], clip: null, recording: null }) : content;
  if (!/^(content|file):/i.test(uri)) return null;

  // Another app's file can only be read by copying it first.
  const copy = new File(Paths.cache, `received-${Date.now()}.dua`);
  try {
    await copyAsync({ from: uri, to: copy.uri });
    return readDuaFile(copy);
  } catch {
    return null;
  } finally {
    if (copy.exists) copy.delete();
  }
}

// ---------------------------------------------------------------------------

/** Something opened from outside, kept until the app is ready: a new user chooses a city first. */
let waiting: string | null = null;
let notify: (() => void) | null = null;

export function keepReceived(uri: string) {
  waiting = uri;
  notify?.();
}

export function takeReceived(): string | null {
  const uri = waiting;
  waiting = null;
  return uri;
}

export function onReceived(listener: () => void): () => void {
  notify = listener;
  return () => {
    if (notify === listener) notify = null;
  };
}
