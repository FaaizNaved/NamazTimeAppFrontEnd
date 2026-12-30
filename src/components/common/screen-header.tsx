import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, Shadows, Spacing } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';

interface HeaderAction {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}

interface ScreenHeaderProps {
  title: string;
  left: HeaderAction;
  right?: HeaderAction;
}

export function ScreenHeader({ title, left, right }: ScreenHeaderProps) {
  const theme = Colors[useAppColorScheme()];

  const renderAction = (action?: HeaderAction) =>
    action ? (
      <TouchableOpacity
        onPress={action.onPress}
        style={styles.action}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={action.label}
      >
        <Ionicons name={action.icon} size={26} color="#FFFFFF" />
      </TouchableOpacity>
    ) : (
      <View style={styles.action} />
    );

  return (
    <View style={[styles.header, { backgroundColor: theme.primary, ...Shadows.lg }]}>
      {renderAction(left)}
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {renderAction(right)}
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
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
});
