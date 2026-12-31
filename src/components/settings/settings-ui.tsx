import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '@/components/common/screen-header';
import { BorderRadius, Shadows, Spacing } from '@/constants/theme';
import { useAppColors } from '@/hooks/use-app-colors';

export function SettingsPage({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useAppColors();
  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title={title} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function SettingsTitle({ children }: { children: string }) {
  const theme = useAppColors();
  return <Text style={[styles.title, { color: theme.textSecondary }]}>{children}</Text>;
}

interface SettingItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  /** Unset: only shows something. */
  onPress?: () => void;
}

export function SettingItem({ icon, label, subtitle, onPress }: SettingItemProps) {
  const theme = useAppColors();
  return (
    <TouchableOpacity
      style={[styles.row, styles.item, { backgroundColor: theme.card, borderColor: theme.borderLight }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      <View style={[styles.icon, { backgroundColor: theme.primary + '15' }]}>
        <Ionicons name={icon} size={22} color={theme.primary} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={18} color={theme.textMuted} /> : null}
    </TouchableOpacity>
  );
}

interface SwitchRowProps {
  label: string;
  subtitle: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function SwitchRow({ label, subtitle, value, onChange }: SwitchRowProps) {
  const theme = useAppColors();
  return (
    <View style={[styles.row, { backgroundColor: theme.card, borderColor: theme.borderLight }]}>
      <View style={styles.text}>
        <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ false: theme.sliderTrack, true: theme.primary + '80' }}
        thumbColor={value ? theme.primary : theme.textMuted}
      />
    </View>
  );
}

interface ChoiceRowProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Colour dots shown before the label. */
  colors?: string[];
}

/** One of several choices, of which one is on. */
export function ChoiceRow({ label, selected, onPress, colors }: ChoiceRowProps) {
  const theme = useAppColors();
  return (
    <TouchableOpacity
      style={[
        styles.row,
        { backgroundColor: theme.card, borderColor: selected ? theme.primary : theme.borderLight },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
    >
      {colors ? (
        <View style={styles.dots}>
          {colors.map((color) => (
            <View key={color} style={[styles.dot, { backgroundColor: color, borderColor: theme.border }]} />
          ))}
        </View>
      ) : null}
      <Text style={[styles.text, styles.choice, { color: theme.text }]}>{label}</Text>
      <Ionicons
        name={selected ? 'checkmark-circle' : 'ellipse-outline'}
        size={22}
        color={selected ? theme.primary : theme.textMuted}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  title: { fontSize: 13, fontWeight: '700', margin: Spacing.xs, marginTop: Spacing.lg, marginBottom: Spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  item: Shadows.sm,
  icon: { width: 42, height: 42, borderRadius: BorderRadius.md, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  label: { fontSize: 16, fontWeight: '600' },
  subtitle: { fontSize: 13, marginTop: 2 },
  choice: { fontSize: 15, fontWeight: '500' },
  dots: { flexDirection: 'row', gap: Spacing.xs },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1 },
});
