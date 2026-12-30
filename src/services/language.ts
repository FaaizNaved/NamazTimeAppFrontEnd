import { storageService } from '@/services/storage-service';

/** Urdu only, English only, or both together. */
export type Language = 'ur' | 'en' | 'both';

export type Translate = (english: string, urdu: string) => string;

const TRANSLATORS: Record<Language, Translate> = {
  en: (english) => english,
  ur: (_english, urdu) => urdu,
  // Labels stand side by side; each sentence gets its own line.
  // The marks around the Urdu (right-to-left isolate) keep its numbers in the right place beside English.
  both: (english, urdu) =>
    `${english}${/[.?]$/.test(english) ? '\n' : ' · '}\u2067${urdu}\u2069`,
};

let current: Language | null = null;

/** Read at once, so the app never opens in the wrong language first. */
export function getLanguage(): Language {
  current ??= storageService.getLanguage();
  return current;
}

export async function saveLanguage(language: Language): Promise<void> {
  current = language;
  await storageService.saveLanguage(language);
}

export function getTranslate(language: Language = getLanguage()): Translate {
  return TRANSLATORS[language];
}
