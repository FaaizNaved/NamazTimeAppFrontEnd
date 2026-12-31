import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  ExpoSpeechRecognitionErrorCode,
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { useTranslate } from '@/contexts/language-context';

export const LISTEN_LANGUAGES = [
  { label: ['Arabic', 'عربی'], code: 'ar-SA' },
  { label: ['Urdu', 'اردو'], code: 'ur-PK' },
  { label: ['Hindi', 'ہندی'], code: 'hi-IN' },
  { label: ['English', 'انگریزی'], code: 'en-US' },
] as const;

export type ListenLanguage = (typeof LISTEN_LANGUAGES)[number]['code'];

export type Message = [english: string, urdu: string];

export const PERMISSION_OFF: Message = [
  'Microphone or speech permission is off. Turn it on in your phone settings.',
  'مائیکروفون کی اجازت بند ہے۔ فون کی ترتیبات میں اسے آن کریں۔',
];
export const NOTHING_HEARD: Message = [
  'Nothing was heard. Turn the volume up and try again.',
  'کچھ سنائی نہیں دیا۔ آواز بڑھا کر دوبارہ کوشش کریں۔',
];
export const NOT_AVAILABLE: Message = [
  'Speech recognition is not available on this phone.',
  'اس فون پر آواز پہچاننے کی سہولت موجود نہیں۔',
];
export const COULD_NOT_LISTEN: Message = [
  'Could not listen. Please try again.',
  'سنا نہیں جا سکا۔ دوبارہ کوشش کریں۔',
];

export const ERROR_MESSAGES: Partial<Record<ExpoSpeechRecognitionErrorCode, Message>> = {
  'not-allowed': PERMISSION_OFF,
  'service-not-allowed': [
    'Speech recognition is turned off on this phone.',
    'اس فون پر آواز پہچاننے کی سہولت بند ہے۔',
  ],
  'language-not-supported': [
    'This phone cannot write down this language yet.',
    'یہ فون ابھی یہ زبان نہیں لکھ سکتا۔',
  ],
  network: [
    'No internet. Connect once, or download the language for offline use.',
    'انٹرنیٹ نہیں ہے۔ ایک بار جڑیں، یا زبان ڈاؤن لوڈ کر لیں۔',
  ],
  'no-speech': NOTHING_HEARD,
  'speech-timeout': NOTHING_HEARD,
  'audio-capture': [
    'The microphone could not be used. Close other apps using it and try again.',
    'مائیکروفون استعمال نہیں ہو سکا۔ دوسری ایپس بند کر کے دوبارہ کوشش کریں۔',
  ],
  busy: [
    'Speech recognition is busy. Wait a moment and try again.',
    'آواز پہچاننے کی سہولت مصروف ہے۔ تھوڑی دیر بعد کوشش کریں۔',
  ],
};

/** Matching language already downloaded on the phone, if there is one. */
export async function findOfflineLocale(language: string): Promise<string | null> {
  try {
    if (!ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) return null;
    const { installedLocales } = await ExpoSpeechRecognitionModule.getSupportedLocales({});
    const prefix = language.split('-')[0];
    return (
      installedLocales.find((locale) => locale.replace('_', '-') === language) ??
      installedLocales.find((locale) => locale.split(/[-_]/)[0] === prefix) ??
      null
    );
  } catch {
    return null;
  }
}

/** Writes down what the microphone hears, and keeps the recording when the phone can. */
export function useDuaListener() {
  const t = useTranslate();
  const [listening, setListening] = useState(false);
  const [finished, setFinished] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [recording, setRecording] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  // Same words as `current`, readable at once: the last result and "end" can
  // arrive together, before React has updated the state.
  const pending = useRef('');
  // Asking for permission takes time; ignore the answer if the screen closed meanwhile.
  const mounted = useRef(true);

  const showPending = (words: string) => {
    pending.current = words;
    setCurrent(words);
  };

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    // Keep words that never got a "final" result, e.g. when stopped mid-sentence.
    const leftover = pending.current;
    if (leftover) setFinished((parts) => [...parts, leftover]);
    showPending('');
  });
  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results[0]?.transcript.trim() ?? '';
    if (event.isFinal) {
      if (transcript) setFinished((parts) => [...parts, transcript]);
      showPending('');
    } else {
      showPending(transcript);
    }
  });
  useSpeechRecognitionEvent('audioend', (event) => {
    if (event.uri) setRecording(event.uri.startsWith('file:') ? event.uri : `file://${event.uri}`);
  });
  useSpeechRecognitionEvent('error', (event) => {
    if (event.error === 'aborted') return;
    setMessage(t(...(ERROR_MESSAGES[event.error] ?? COULD_NOT_LISTEN)));
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      ExpoSpeechRecognitionModule.abort();
    };
  }, []);

  const start = async (language: ListenLanguage) => {
    setMessage('');
    setFinished([]);
    showPending('');
    setRecording(null);

    try {
      const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!mounted.current) return;
      if (!granted) {
        setMessage(t(...PERMISSION_OFF));
        return;
      }
      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
        setMessage(t(...NOT_AVAILABLE));
        return;
      }

      const offlineLocale = await findOfflineLocale(language);
      if (!mounted.current) return;

      ExpoSpeechRecognitionModule.start({
        lang: offlineLocale ?? language,
        requiresOnDeviceRecognition: offlineLocale !== null,
        interimResults: true,
        continuous: true,
        maxAlternatives: 1,
        recordingOptions: { persist: ExpoSpeechRecognitionModule.supportsRecording() },
        // iOS: let the video keep playing out loud while the microphone listens.
        iosCategory: {
          category: 'playAndRecord',
          categoryOptions: ['defaultToSpeaker', 'allowBluetooth', 'mixWithOthers'],
          mode: 'default',
        },
      });
    } catch {
      setMessage(t(...COULD_NOT_LISTEN));
    }
  };

  const downloadOffline = async (language: ListenLanguage) => {
    try {
      const result = await ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({
        locale: language,
      });
      setMessage(
        result.status === 'download_success'
          ? t(
              'Downloaded. This language now works without internet.',
              'ڈاؤن لوڈ ہو گئی۔ اب یہ زبان انٹرنیٹ کے بغیر چلے گی۔'
            )
          : result.status === 'opened_dialog'
            ? t(
                'Finish the download in the window that opened.',
                'کھلنے والی ونڈو میں ڈاؤن لوڈ مکمل کریں۔'
              )
            : t('Download cancelled.', 'ڈاؤن لوڈ منسوخ ہو گیا۔')
      );
    } catch {
      setMessage(
        t(
          'This phone cannot download this language for offline use.',
          'یہ فون یہ زبان ڈاؤن لوڈ نہیں کر سکتا۔'
        )
      );
    }
  };

  return {
    listening,
    transcript: [...finished, current].filter(Boolean).join(' '),
    recording,
    message,
    start,
    stop: () => ExpoSpeechRecognitionModule.stop(),
    // The offline download needs Android 13 or newer.
    canDownloadOffline: Platform.OS === 'android' && Number(Platform.Version) >= 33,
    downloadOffline,
  };
}
