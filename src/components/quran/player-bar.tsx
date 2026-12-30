import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Shadows, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { quranPlayer, usePlayer } from '@/services/quran-player';

/** Stays at the bottom of every screen while a recitation is loaded. */
export function PlayerBar() {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const { bottom } = useSafeAreaInsets();
  const { current, label, title, playing, loading, error } = usePlayer();
  if (!current) return null;

  const button = (name: keyof typeof Ionicons.glyphMap, text: string, onPress: () => void, size = 24) => (
    <TouchableOpacity
      onPress={onPress}
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel={text}
    >
      <Ionicons name={name} size={size} color={theme.primary} />
    </TouchableOpacity>
  );

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: theme.card, borderTopColor: theme.border, paddingBottom: bottom + Spacing.sm },
        Shadows.lg,
      ]}
    >
      <View style={styles.text}>
        <Text style={[styles.label, { color: theme.text }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.title, { color: error ? theme.error : theme.textSecondary }]} numberOfLines={2}>
          {error ?? title}
        </Text>
      </View>
      {button('play-skip-back', t('Previous ayah', 'پچھلی آیت'), () => quranPlayer.skip(-1))}
      {loading ? (
        <ActivityIndicator style={styles.spinner} color={theme.primary} />
      ) : (
        button(playing ? 'pause-circle' : 'play-circle', playing ? t('Pause', 'روکیں') : t('Play', 'چلائیں'), quranPlayer.toggle, 44)
      )}
      {button('play-skip-forward', t('Next ayah', 'اگلی آیت'), () => quranPlayer.skip(1))}
      {button('close', t('Stop', 'بند کریں'), quranPlayer.stop)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1, marginRight: Spacing.sm },
  label: { fontSize: 15, fontWeight: '700' },
  title: { fontSize: 13, marginTop: 2 },
  button: { minWidth: 40, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  spinner: { width: 44, height: 48 },
});
