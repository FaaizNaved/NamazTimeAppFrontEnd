import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenHeader } from '@/components/common/screen-header';
import { Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { isExpoGo } from '@/utils/runtime';

// Speech recognition is a native module that Expo Go does not contain,
// and just importing it there would crash the screen.
const VoicePanel: typeof import('@/components/voice/voice-panel').default | null = isExpoGo
  ? null
  : // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@/components/voice/voice-panel').default;

export default function VoiceScreen() {
  const theme = useAppColors();
  const t = useTranslate();

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title={t('Speak to open', 'بول کر کھولیں')} />
      {VoicePanel ? (
        <VoicePanel />
      ) : (
        <Text style={[styles.note, { color: theme.textSecondary }]}>
          {t('Voice works only in the installed app, not in Expo Go.', 'آواز صرف انسٹال کی گئی ایپ میں چلتی ہے، Expo Go میں نہیں۔')}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  note: { padding: Spacing.xl, fontSize: 16, textAlign: 'center' },
});
