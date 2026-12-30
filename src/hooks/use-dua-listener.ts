import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  ExpoSpeechRecognitionErrorCode,
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';

export const LISTEN_LANGUAGES = [
  { label: 'Arabic', code: 'ar-SA' },
  { label: 'Urdu', code: 'ur-PK' },
  { label: 'Hindi', code: 'hi-IN' },
  { label: 'English', code: 'en-US' },
] as const;

export type ListenLanguage = (typeof LISTEN_LANGUAGES)[number]['code'];

const ERROR_MESSAGES: Partial<Record<ExpoSpeechRecognitionErrorCode, string>> = {
  'not-allowed': 'Microphone or speech permission is off. Turn it on in your phone settings.',
  'service-not-allowed': 'Speech recognition is turned off on this phone.',
  'language-not-supported': 'This phone cannot write down this language yet.',
  network: 'No internet. Connect once, or download the language for offline use.',
  'no-speech': 'Nothing was heard. Turn the volume up and try again.',
  'speech-timeout': 'Nothing was heard. Turn the volume up and try again.',
  'audio-capture': 'The microphone could not be used. Close other apps using it and try again.',
  busy: 'Speech recognition is busy. Wait a moment and try again.',
};

/** Matching language already downloaded on the phone, if there is one. */
async function findOfflineLocale(language: ListenLanguage): Promise<string | null> {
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
    setMessage(ERROR_MESSAGES[event.error] ?? 'Could not listen. Please try again.');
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
        setMessage(ERROR_MESSAGES['not-allowed'] ?? '');
        return;
      }
      if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
        setMessage('Speech recognition is not available on this phone.');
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
      setMessage('Could not listen. Please try again.');
    }
  };

  const downloadOffline = async (language: ListenLanguage) => {
    try {
      const result = await ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({
        locale: language,
      });
      setMessage(
        result.status === 'download_success'
          ? 'Downloaded. This language now works without internet.'
          : result.status === 'opened_dialog'
            ? 'Finish the download in the window that opened.'
            : 'Download cancelled.'
      );
    } catch {
      setMessage('This phone cannot download this language for offline use.');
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
