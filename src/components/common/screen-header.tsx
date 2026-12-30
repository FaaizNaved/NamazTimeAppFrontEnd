import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDrawer } from '@/components/common/drawer-context';
import { BorderRadius, Colors, Shadows, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';

interface HeaderAction {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Unset: the back arrow. */
  left?: HeaderAction;
  /** Unset: the menu, or nothing on a form (`left` set), where leaving by mistake loses what was typed. */
  right?: HeaderAction;
}

export function ScreenHeader({ title, subtitle, left, right }: ScreenHeaderProps) {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const router = useRouter();
  const { toggleDrawer } = useDrawer();

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(main)/home'));

  const renderAction = (action: HeaderAction) => (
    <TouchableOpacity
      onPress={action.onPress}
      style={styles.action}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={action.label}
    >
      <Ionicons name={action.icon} size={26} color="#FFFFFF" />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.header, { backgroundColor: theme.primary, ...Shadows.lg }]}>
      {renderAction(left ?? { icon: 'arrow-back', label: t('Back', 'واپس'), onPress: goBack })}
      <View style={styles.center}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {left && !right ? (
        <View style={styles.action} />
      ) : (
        renderAction(right ?? { icon: 'menu', label: t('Menu', 'مینو'), onPress: toggleDrawer })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 54,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: BorderRadius.xl,
    borderBottomRightRadius: BorderRadius.xl,
  },
  action: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center' },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  subtitle: { fontSize: 13, color: '#FFFFFFD0', marginTop: 2, textAlign: 'center' },
});
