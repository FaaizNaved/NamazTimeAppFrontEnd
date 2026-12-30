import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PRAYER_KEYS, PrayerKey, prayerLabel } from '@/constants/prayers';
import { BorderRadius, Colors, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';

interface PrayerChipsProps {
  selected: PrayerKey[];
  onPress: (prayer: PrayerKey) => void;
  prayers?: readonly PrayerKey[];
  /** Extra first chip, e.g. "All". */
  first?: { label: string; selected: boolean; onPress: () => void };
}

export function PrayerChips({ selected, onPress, prayers = PRAYER_KEYS, first }: PrayerChipsProps) {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();

  const chip = (key: string, label: string, isSelected: boolean, press: () => void) => (
    <TouchableOpacity
      key={key}
      onPress={press}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      style={[
        styles.chip,
        {
          backgroundColor: isSelected ? theme.primary : theme.card,
          borderColor: isSelected ? theme.primary : theme.border,
        },
      ]}
    >
      <Text style={[styles.text, { color: isSelected ? '#FFFFFF' : theme.text }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.row}>
      {first ? chip('first', first.label, first.selected, first.onPress) : null}
      {prayers.map((key) =>
        chip(key, prayerLabel(key, t), selected.includes(key), () => onPress(key))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  text: { fontSize: 14, fontWeight: '600' },
});
