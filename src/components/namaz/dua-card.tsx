import React, { useCallback } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import type { Dua } from '@/data/namaz';
import { quranPlayer } from '@/services/quran-player';

type Voice = 'ar' | 'ur' | 'en';

async function speak(text: string, language: 'ur' | 'en') {
  if (language === 'ur') {
    const voices = await Speech.getAvailableVoicesAsync().catch(() => []);
    if (!voices.some((v) => v.language.toLowerCase().startsWith('ur'))) {
      Alert.alert(
        'No Urdu voice on this phone',
        'Add it in phone Settings: search "Text-to-speech", open the Google engine, tap "Install voice data" and choose Urdu.'
      );
      return;
    }
  }
  Speech.speak(text, { language, rate: 0.9 });
}

/** One player for a screen of duas. It goes quiet when the screen is left. */
export function useDuaVoice() {
  const player = useAudioPlayer(null);

  const hush = useCallback(() => {
    void Speech.stop();
    quranPlayer.pause();
    player.pause();
  }, [player]);

  useFocusEffect(
    useCallback(
      () => () => {
        void Speech.stop();
        try {
          player.pause();
        } catch {
          // already released with the screen
        }
      },
      [player]
    )
  );

  const listen = async (dua: Dua, voice: Voice) => {
    hush();
    if (voice !== 'ar') {
      await speak(voice === 'ur' ? dua.urdu : dua.english, voice);
      return;
    }
    await setAudioModeAsync({ playsInSilentMode: true });
    player.replace(dua.audio!);
    player.play();
  };

  return { hush, listen };
}

export function DuaCard({ dua, onListen }: { dua: Dua; onListen: (dua: Dua, voice: Voice) => void }) {
  const theme = Colors[useAppColorScheme()];
  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.borderLight }]}>
      <Text style={[styles.title, { color: theme.primary }]}>
        {dua.title}
        {dua.times ? ` (${dua.times})` : ''}
      </Text>
      <Text style={[styles.arabic, { color: theme.text }]}>{dua.arabic}</Text>
      <Text style={[styles.roman, { color: theme.text }]}>{dua.roman}</Text>
      <Text style={[styles.urdu, { color: theme.textSecondary }]}>{dua.urdu}</Text>
      <Text style={[styles.body, { color: theme.textSecondary }]}>{dua.english}</Text>
      <View style={styles.voices}>
        {(['ar', 'ur', 'en'] as const)
          .filter((v) => v !== 'ar' || dua.audio)
          .map((v) => (
            <TouchableOpacity
              key={v}
              style={[styles.voice, { borderColor: theme.primary }]}
              onPress={() => onListen(dua, v)}
              accessibilityRole="button"
            >
              <Ionicons name="volume-high" size={16} color={theme.primary} />
              <Text style={[styles.voiceText, { color: theme.primary }]}>
                {{ ar: 'Arabic', ur: 'Urdu', en: 'English' }[v]}
              </Text>
            </TouchableOpacity>
          ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.lg, borderRadius: BorderRadius.md, borderWidth: 1, marginBottom: Spacing.md },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  arabic: { fontSize: 26, lineHeight: 50, textAlign: 'right', writingDirection: 'rtl' },
  roman: { fontSize: 15, lineHeight: 23, fontStyle: 'italic', marginTop: Spacing.sm },
  urdu: { fontSize: 18, lineHeight: 34, textAlign: 'right', writingDirection: 'rtl', marginTop: Spacing.sm },
  body: { fontSize: 16, lineHeight: 24, marginTop: Spacing.xs },
  voices: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  voice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 44,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
  },
  voiceText: { fontSize: 14, fontWeight: '600' },
});
