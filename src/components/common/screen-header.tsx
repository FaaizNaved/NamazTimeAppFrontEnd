import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { useDrawer } from '@/components/common/drawer-context';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Shows a back arrow in place of the menu. */
  back?: boolean;
}

export function ScreenHeader({ title, subtitle, back }: ScreenHeaderProps) {
  const { toggleDrawer } = useDrawer();
  const router = useRouter();
  const theme = Colors[useAppColorScheme()];

  return (
    <View style={[styles.header, { backgroundColor: theme.primary }, Shadows.lg]}>
      <TouchableOpacity
        onPress={back ? () => router.back() : toggleDrawer}
        style={styles.button}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={back ? 'Back' : 'Menu'}
      >
        <Ionicons name={back ? 'arrow-back' : 'menu'} size={26} color="#FFFFFF" />
      </TouchableOpacity>
      <View style={styles.center}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 54,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    borderBottomLeftRadius: BorderRadius.xl,
    borderBottomRightRadius: BorderRadius.xl,
  },
  button: { padding: Spacing.sm, marginLeft: -Spacing.sm },
  center: { flex: 1, alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.5 },
  subtitle: { fontSize: 13, color: '#FFFFFFD0', marginTop: 2 },
  spacer: { width: 34 },
});
