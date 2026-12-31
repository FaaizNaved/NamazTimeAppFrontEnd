import { useEffect, useRef, useState } from 'react';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useTranslate } from '@/contexts/language-context';
import {
  COULD_NOT_LISTEN,
  ERROR_MESSAGES,
  findOfflineLocale,
  NOT_AVAILABLE,
  NOTHING_HEARD,
  PERMISSION_OFF,
} from '@/hooks/use-dua-listener';

export const VOICE_LANGUAGES = [
  { code: 'ur-PK', label: 'اردو' },
  { code: 'hi-IN', label: 'हिन्दी' },
  { code: 'en-IN', label: 'English' },
] as const;

export type VoiceLanguage = (typeof VOICE_LANGUAGES)[number]['code'];

/** Helps the phone to hear words it would not expect. */
const EXPECTED: Record<VoiceLanguage, string[]> = {
  'ur-PK': ['فجر کی دعا کھولو', 'ظہر', 'عصر', 'مغرب', 'عشاء', 'سورہ', 'کلمہ', 'تسبیح', 'قبلہ'],
  'hi-IN': ['फ़जर की दुआ खोलो', 'ज़ुहर', 'असर', 'मग़रिब', 'ईशा', 'सूरह', 'कलमा', 'तस्बीह', 'क़िबला'],
  'en-IN': ['open Fajr dua', 'Dhuhr', 'Asr', 'Maghrib', 'Isha', 'Surah', 'Kalma', 'Tasbih', 'Qibla'],
};

/** Listens to one sentence, then gives the phone's guesses at what was said, best first. */
export function useVoiceCommand(onHeard: (guesses: string[]) => void) {
  const t = useTranslate();
  const [listening, setListening] = useState(false);
  const [words, setWords] = useState('');
  const [message, setMessage] = useState('');
  const mounted = useRef(true);
  // The best guesses so far: some phones stop without ever calling one final.
  const guesses = useRef<string[]>([]);
  const language = useRef<VoiceLanguage>('ur-PK');

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('result', (event) => {
    const heard = event.results.map((result) => result.transcript.trim()).filter(Boolean);
    if (heard.length === 0) return;
    guesses.current = heard;
    setWords(heard[0]);
  });
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    const heard = guesses.current;
    guesses.current = [];
    if (heard.length) {
      setMessage('');
      onHeard(heard);
    }
  });
  useSpeechRecognitionEvent('error', (event) => {
    if (event.error === 'aborted') return;
    // Spoken Urdu and Hindi are close, and more phones know Hindi.
    if (event.error === 'language-not-supported' && language.current === 'ur-PK') {
      void listen('hi-IN');
      return;
    }
    if (guesses.current.length === 0) {
      setMessage(t(...(ERROR_MESSAGES[event.error] ?? COULD_NOT_LISTEN)));
    }
  });
  useSpeechRecognitionEvent('nomatch', () => setMessage(t(...NOTHING_HEARD)));

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      ExpoSpeechRecognitionModule.abort();
    };
  }, []);

  const listen = async (code: VoiceLanguage) => {
    language.current = code;
    guesses.current = [];
    setMessage('');
    setWords('');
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
      const offlineLocale = await findOfflineLocale(code);
      if (!mounted.current) return;
      ExpoSpeechRecognitionModule.start({
        lang: offlineLocale ?? code,
        requiresOnDeviceRecognition: offlineLocale !== null,
        interimResults: true,
        continuous: false,
        maxAlternatives: 5,
        contextualStrings: EXPECTED[code],
      });
    } catch {
      setMessage(t(...COULD_NOT_LISTEN));
    }
  };

  return { listening, words, message, listen, stop: () => ExpoSpeechRecognitionModule.stop() };
}
