import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { type Href, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { useVoiceCommand, VOICE_LANGUAGES, VoiceLanguage } from '@/hooks/use-voice-command';
import { duaStorage } from '@/services/dua-storage';
import { getLanguage } from '@/services/language';
import { quranPlayer } from '@/services/quran-player';
import { storageService } from '@/services/storage-service';
import { understandAny, VoiceMatch } from '@/services/voice-commands';

const EXAMPLES: Record<VoiceLanguage, string[]> = {
  'ur-PK': ['فجر کی دعا کھولو', 'سونے کی دعا', 'سورہ رحمٰن سناؤ', 'پہلا کلمہ', 'قبلہ دکھاؤ'],
  'hi-IN': ['फ़जर की दुआ खोलो', 'सोने की दुआ', 'सूरह रहमान सुनाओ', 'पहला कलमा', 'क़िबला दिखाओ'],
  'en-IN': ['Open Fajr dua', 'Dua before sleeping', 'Play Surah Rahman', 'First kalma', 'Open Qibla'],
};

function savedLanguage(): VoiceLanguage {
  const saved = storageService.getChoice('VOICE_LANGUAGE');
  return (
    VOICE_LANGUAGES.find(({ code }) => code === saved)?.code ??
    (getLanguage() === 'en' ? 'en-IN' : 'ur-PK')
  );
}

/** Listens as soon as it opens, then goes to what was asked for. */
export default function VoicePanel() {
  const theme = useAppColors();
  const t = useTranslate();
  const router = useRouter();
  const [language, setLanguage] = useState(savedLanguage);
  /** Null until something was heard; empty when it was not understood. */
  const [choices, setChoices] = useState<VoiceMatch[] | null>(null);

  const open = ({ route }: VoiceMatch) => {
    if (route === '/(main)/home') router.dismissTo('/(main)/home');
    // Back from what opened goes to the screen before this one.
    else router.replace(route as Href);
  };

  const voice = useVoiceCommand((guesses) => {
    const found = understandAny(guesses, duaStorage.list());
    if (found.length === 1) open(found[0]);
    else setChoices(found);
  });

  const start = (code: VoiceLanguage) => {
    setChoices(null);
    quranPlayer.pause(); // or the microphone hears the recitation
    void voice.listen(code);
  };

  useEffect(() => {
    start(language);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (code: VoiceLanguage) => {
    setLanguage(code);
    void storageService.saveChoice('VOICE_LANGUAGE', code);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.languages}>
        {VOICE_LANGUAGES.map(({ code, label }) => {
          const selected = code === language;
          return (
            <TouchableOpacity
              key={code}
              disabled={voice.listening}
              onPress={() => choose(code)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled: voice.listening }}
              style={[
                styles.language,
                {
                  backgroundColor: selected ? theme.primary : theme.card,
                  borderColor: selected ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={[styles.languageText, { color: selected ? '#FFFFFF' : theme.text }]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        onPress={() => (voice.listening ? voice.stop() : start(language))}
        accessibilityRole="button"
        accessibilityLabel={voice.listening ? t('Stop', 'روکیں') : t('Speak', 'بولیں')}
        activeOpacity={0.8}
        style={[styles.mic, { backgroundColor: voice.listening ? theme.error : theme.primary }]}
      >
        <Ionicons name={voice.listening ? 'stop' : 'mic'} size={48} color="#FFFFFF" />
      </TouchableOpacity>

      <Text style={[styles.words, { color: theme.text }]}>
        {voice.words ||
          (voice.listening
            ? t('Listening… speak now', 'سن رہا ہے… اب بولیں')
            : t('Tap the mic and speak', 'مائیک دبائیں اور بولیں'))}
      </Text>
      {voice.message ? <Text style={[styles.note, { color: theme.error }]}>{voice.message}</Text> : null}

      {choices?.length ? (
        <>
          <Text style={[styles.note, { color: theme.textSecondary }]}>
            {t('Which one?', 'کون سی؟')}
          </Text>
          {choices.map((choice) => (
            <TouchableOpacity
              key={choice.route}
              onPress={() => open(choice)}
              accessibilityRole="button"
              style={[styles.choice, { backgroundColor: theme.card, borderColor: theme.borderLight }]}
            >
              <Text style={[styles.choiceText, { color: theme.text }]}>
                {choice.title[0] === choice.title[1] ? choice.title[0] : t(...choice.title)}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
            </TouchableOpacity>
          ))}
        </>
      ) : null}

      {choices?.length === 0 ? (
        <Text style={[styles.note, { color: theme.error }]}>
          {t('Could not find that. Try saying it another way.', 'یہ نہیں ملا۔ دوسرے الفاظ میں کہیں۔')}
        </Text>
      ) : null}

      {!choices?.length && (
        <View style={[styles.examples, { backgroundColor: theme.card, borderColor: theme.borderLight }]}>
          <Text style={[styles.examplesTitle, { color: theme.textSecondary }]}>
            {t('You can say', 'آپ کہہ سکتے ہیں')}
          </Text>
          {EXAMPLES[language].map((example) => (
            <Text key={example} style={[styles.example, { color: theme.text }]}>
              {example}
            </Text>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  languages: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm },
  language: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  languageText: { fontSize: 15, fontWeight: '600' },
  mic: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.xl,
  },
  words: { fontSize: 20, lineHeight: 34, textAlign: 'center', fontWeight: '600' },
  note: { fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: Spacing.md },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginTop: Spacing.md,
  },
  choiceText: { flex: 1, fontSize: 16, fontWeight: '600' },
  examples: { marginTop: Spacing.xl, padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1 },
  examplesTitle: { fontSize: 13, fontWeight: '700', marginBottom: Spacing.sm },
  example: { fontSize: 17, lineHeight: 32 },
});
