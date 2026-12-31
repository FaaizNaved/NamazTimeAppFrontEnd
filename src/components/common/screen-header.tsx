import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDrawer } from '@/components/common/drawer-context';
import { BorderRadius, Shadows, Spacing, NotMirrored } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppTheme } from '@/contexts/theme-context';
import { useAppColors } from '@/hooks/use-app-colors';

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
  right?: HeaderAction;
}

/** The menu is always in the corner the user chose, except on a form (`left` is a close button), where leaving by mistake loses what was typed. */
export function ScreenHeader({ title, subtitle, left, right }: ScreenHeaderProps) {
  const theme = useAppColors();
  const t = useTranslate();
  const router = useRouter();
  const { toggleDrawer } = useDrawer();
  const { menuSide } = useAppTheme();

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

  const menu = left?.icon === 'close' ? null : renderAction({ icon: 'menu', label: t('Menu', 'مینو'), onPress: toggleDrawer });

  return (
    <View style={[styles.header, { backgroundColor: theme.primary, ...Shadows.lg }]}>
      {menuSide === 'left' && menu}
      {renderAction(left ?? { icon: 'arrow-back', label: t('Back', 'واپس'), onPress: goBack })}
      <View style={styles.center}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right ? renderAction(right) : <View style={menuSide === 'right' && menu ? null : styles.action} />}
      {menuSide === 'right' && menu}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    ...NotMirrored,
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
