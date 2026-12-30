import { useSyncExternalStore } from 'react';
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { stopAdhan } from '@/services/adhan-player';
import { passages, rowKey, type ReaderRow } from '@/services/quran';
import { getTranslate } from '@/services/language';
import { updateJournal } from '@/services/journal';
import { getNextPrayer } from '@/services/prayer-times';
import { storageService, TranslationLanguage } from '@/services/storage-service';

type Voice = 'ar' | 'ur' | 'en';

/** Alafasy, Shamshad Ali Khan and Ibrahim Walk. The second host is used when the first fails. */
const VOICES: Record<Voice, { cdn: string; mirror: string }> = {
  ar: { cdn: '64/ar.alafasy', mirror: 'Alafasy_64kbps' },
  ur: { cdn: '64/ur.khan', mirror: 'translations/urdu_shamshad_ali_khan_46kbps' },
  en: { cdn: '192/en.walk', mirror: 'English/Sahih_Intnl_Ibrahim_Walk_192kbps' },
};
const DOWNLOAD_TIMEOUT_MS = 20_000;
const PREFETCH = 3;

interface Track {
  row: ReaderRow;
  voice: Voice;
}

export interface PlayerState {
  title: string;
  /** `surah:ayah` being played, or null when nothing is loaded. */
  current: string | null;
  label: string;
  playing: boolean;
  loading: boolean;
  error: string | null;
}

const IDLE: PlayerState = {
  title: '',
  current: null,
  label: '',
  playing: false,
  loading: false,
  error: null,
};

let state = IDLE;
const listeners = new Set<() => void>();
function setState(changes: Partial<PlayerState>) {
  state = { ...state, ...changes };
  listeners.forEach((l) => l());
}

let player: AudioPlayer | null = null;
let queue: Track[] = [];
/** Where the reader opens what is playing, for "Continue listening". */
let href = '';
/** Previous and next move by one track inside a longer passage, so they do not jump out of the translation. */
let byTrack = false;
let index = 0;
/** Goes up on every jump, so a slow download cannot start playing after the user has moved on. */
let turn = 0;
/** The turn whose track is in the player, and the one heard playing: "finished" events of the track before arrive late. */
let loadedTurn = -1;
let startedTurn = -1;
/** The recitation gives way when the next adhan starts. */
let adhanAt = Infinity;

const pad = (n: number) => String(n).padStart(3, '0');

function folder(root: Directory, voice: Voice): Directory {
  const dir = new Directory(root, 'quran', voice);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/** A phone that dies while saving can leave an empty file, which must be fetched again. */
const isSaved = (file: File) => file.exists && file.size > 0;

function savedFile({ row, voice }: Track): File | null {
  const name = `${row.recording}.mp3`;
  for (const root of [Paths.document, Paths.cache]) {
    const file = new File(folder(root, voice), name);
    if (isSaved(file)) return file;
  }
  return null;
}

/** Returns the recording on disk, fetching it first if needed. `keep` survives the system clearing the cache. */
async function fetchTrack(track: Track, keep = false): Promise<File> {
  const saved = savedFile(track);
  const target = new File(
    folder(keep ? Paths.document : Paths.cache, track.voice),
    `${track.row.recording}.mp3`
  );
  if (saved && (!keep || saved.uri === target.uri)) return saved;
  if (saved) {
    if (target.exists) target.delete();
    saved.copy(target);
    return target;
  }

  const { cdn, mirror } = VOICES[track.voice];
  // The bismillah is recorded as ayah 1:1.
  const [s, a] = track.row.ayah === 0 ? [1, 1] : [track.row.surah.n, track.row.ayah];
  const urls = [
    `https://cdn.islamic.network/quran/audio/${cdn}/${track.row.recording}.mp3`,
    `https://everyayah.com/data/${mirror}/${pad(s)}${pad(a)}.mp3`,
  ];
  for (const url of urls) {
    // Under a temporary name until complete, so a broken download is never taken for a recording.
    const part = new File(Paths.cache, `${Date.now()}-${Math.random().toString(36).slice(2)}.part`);
    try {
      await Promise.race([
        File.downloadFileAsync(url, part),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), DOWNLOAD_TIMEOUT_MS)),
      ]);
      if (isSaved(target)) part.delete();
      else {
        if (target.exists) target.delete();
        part.move(target);
      }
      return target;
    } catch {
      if (part.exists) part.delete();
    }
  }
  throw new Error(
    getTranslate()('No internet connection. Check it and press play again.', 'انٹرنیٹ نہیں ہے۔ چیک کر کے دوبارہ چلائیں۔')
  );
}

export interface ListenOptions {
  translation: TranslationLanguage;
  /** Translation after this many ayahs; 0 is after the whole surah. */
  translateEvery: number;
  repeat: number;
}

function tracksFor(rows: ReaderRow[], { translation, translateEvery, repeat }: ListenOptions): Track[] {
  return passages(rows, translateEvery).flatMap((passage) => [
    ...Array.from({ length: repeat }, () => passage.map((row) => ({ row, voice: 'ar' as Voice }))).flat(),
    ...(translation === 'none' ? [] : passage.map((row) => ({ row, voice: translation as Voice }))),
  ]);
}

function getPlayer(): AudioPlayer {
  if (!player) {
    player = createAudioPlayer(null, { updateInterval: 500 });
    player.addListener('playbackStatusUpdate', (status) => {
      if (status.playing && Date.now() >= adhanAt) {
        void watchForAdhan();
        quranPlayer.pause();
        return;
      }
      if (status.playing && loadedTurn === turn) startedTurn = turn;
      if (status.didJustFinish) {
        if (startedTurn !== turn) return;
        void playIndex(index + 1);
      } else if (!state.loading && state.current && status.playing !== state.playing) {
        setState({ playing: status.playing }); // paused from the lock screen, or by a call
      }
    });
  }
  return player;
}

async function watchForAdhan() {
  adhanAt = Infinity;
  const [location, settings, prefs, adhanEnabled] = await Promise.all([
    storageService.getLocation(),
    storageService.getSettings(),
    storageService.getNotificationPrefs(),
    storageService.getAdhanEnabled(),
  ]);
  if (!location || !adhanEnabled) return;
  const { key, at } = getNextPrayer(location, settings);
  if (prefs[key].enabled) adhanAt = at.getTime();
}

async function playIndex(next: number) {
  const mine = ++turn;
  const track = queue[next];
  if (!track) {
    quranPlayer.stop();
    return;
  }
  index = next;
  const { surah, ayah } = track.row;
  const t = getTranslate();
  const place = `${surah.en} · ${ayah === 0 ? 'Bismillah' : t(`Ayah ${ayah}`, `آیت ${ayah}`)}`;
  const label = track.voice === 'ar' ? place : `${place} · ${track.voice === 'ur' ? 'اردو' : 'English'}`;
  updateJournal(() => ({ lastHeard: { href: `${href}&from=${rowKey(track.row)}`, label: state.title.endsWith(surah.en) ? place : `${state.title} · ${place}` } }));
  setState({ current: rowKey(track.row), label, loading: !savedFile(track), error: null });

  try {
    const file = await fetchTrack(track);
    if (mine !== turn) return;
    const p = getPlayer();
    p.replace({ uri: file.uri });
    loadedTurn = mine;
    p.play();
    p.setActiveForLockScreen(true, { title: label, artist: state.title });
    setState({ loading: false, playing: true });
    for (const ahead of queue.slice(next + 1, next + 1 + PREFETCH)) {
      await fetchTrack(ahead).catch(() => {});
      if (mine !== turn) return;
    }
  } catch (e) {
    if (mine === turn) {
      setState({ loading: false, playing: false, error: (e as Error).message });
    }
  }
}

export const quranPlayer = {
  play: async (title: string, link: string, rows: ReaderRow[], options: ListenOptions, from = 0) => {
    await stopAdhan();
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
    await watchForAdhan();
    // A passage starts at the ayah the user chose, not in the middle of one.
    queue = [...tracksFor(rows.slice(0, from), options), ...tracksFor(rows.slice(from), options)];
    href = link;
    byTrack = options.translateEvery !== 1;
    setState({ title });
    await playIndex(Math.max(0, queue.findIndex((t) => t.row === rows[from])));
  },

  toggle: async () => {
    if (state.playing) {
      quranPlayer.pause();
      return;
    }
    await watchForAdhan(); // the last one may be what paused us
    if (state.error || !player) void playIndex(index);
    else {
      player.play();
      setState({ playing: true });
    }
  },

  pause: () => {
    if (!state.current) return;
    if (state.loading) turn++; // a download in progress must not start playing
    player?.pause();
    setState({ playing: false, ...(state.loading && { loading: false, error: getTranslate()('Paused', 'رکا ہوا ہے') }) });
  },

  /** Moves by whole ayahs. */
  skip: async (by: 1 | -1) => {
    await watchForAdhan();
    if (byTrack) {
      void playIndex(Math.max(0, index + by));
      return;
    }
    const here = queue[index]?.row;
    if (!here) return;
    const rows = [...new Set(queue.map((t) => t.row))];
    const target = rows[Math.max(0, rows.indexOf(here) + by)];
    void playIndex(target ? queue.findIndex((t) => t.row === target) : queue.length);
  },

  stop: () => {
    turn++;
    player?.pause();
    player?.clearLockScreenControls();
    queue = [];
    index = 0;
    setState(IDLE);
  },
};

export function isDownloaded(rows: ReaderRow[], translation: TranslationLanguage): boolean {
  return tracksFor(rows, { translation, translateEvery: 1, repeat: 1 }).every(
    (t) => isSaved(new File(folder(Paths.document, t.voice), `${t.row.recording}.mp3`))
  );
}

/** Saves every recording of these ayahs for listening without internet. Resolves to how many failed. */
export async function downloadRows(
  rows: ReaderRow[],
  translation: TranslationLanguage,
  onProgress: (done: number, total: number) => void
): Promise<number> {
  const tracks = tracksFor(rows, { translation, translateEvery: 1, repeat: 1 });
  let next = 0;
  let done = 0;
  let failed = 0;
  const worker = async () => {
    while (next < tracks.length && failed < 5) {
      const track = tracks[next++];
      await fetchTrack(track, true).catch(() => failed++);
      onProgress(++done, tracks.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return failed;
}

export function usePlayer(): PlayerState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );
}
