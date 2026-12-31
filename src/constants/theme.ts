/**
 * Islamic-inspired design system for Namaz Time App.
 * Deep teal primary + gold accent with warm cream / dark navy backgrounds.
 */

import { Platform, type ViewStyle } from 'react-native';

export const Colors = {
  light: {
    primary: '#0D7377',
    primaryLight: '#14A3A8',
    accent: '#D4A843',
    accentLight: '#E8C96E',
    background: '#FAF5EE',
    card: '#FFFFFF',
    cardElevated: '#FFF8F0',
    text: '#1C1C1E',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',
    border: '#E5E7EB',
    borderLight: '#F3F4F6',
    icon: '#6B7280',
    tint: '#0D7377',
    success: '#10B981',
    successLight: '#D1FAE5',
    error: '#EF4444',
    overlay: 'rgba(0,0,0,0.4)',
    slider: '#0D7377',
    sliderTrack: '#E5E7EB',
  },
  dark: {
    primary: '#14B8A6',
    primaryLight: '#0D9488',
    accent: '#F5CC5E',
    accentLight: '#D4A843',
    background: '#000000',
    card: '#0A0A0A',
    cardElevated: '#121212',
    text: '#F0F0F0',
    textSecondary: '#9CA3AF',
    textMuted: '#6B7280',
    border: '#2D3748',
    borderLight: '#374151',
    icon: '#9CA3AF',
    tint: '#14B8A6',
    success: '#34D399',
    successLight: '#064E3B',
    error: '#F87171',
    overlay: 'rgba(0,0,0,0.6)',
    slider: '#14B8A6',
    sliderTrack: '#374151',
  },
};

export type Palette = typeof Colors.light;

type ThemeColors = Partial<Palette> & Pick<Palette, 'primary' | 'primaryLight' | 'accent'>;

/** Everything not listed here comes from Colors. Dark versions keep the pure black background. */
const THEMES = {
  teal: { name: ['Teal', 'فیروزی'], light: Colors.light, dark: Colors.dark },
  green: {
    name: ['Green', 'سبز'],
    light: { primary: '#1B6B3A', primaryLight: '#2E8B57', accent: '#C19A2E', background: '#F3F8F1', cardElevated: '#F7FBF5' },
    dark: { primary: '#1F9D57', primaryLight: '#1B6B3A', accent: '#F0CB5B' },
  },
  blue: {
    name: ['Blue', 'نیلا'],
    light: { primary: '#1E4E8C', primaryLight: '#3B74BD', accent: '#CF9F35', background: '#F2F6FB', cardElevated: '#F7FAFD' },
    dark: { primary: '#3B82F6', primaryLight: '#1E4E8C', accent: '#F5CC5E' },
  },
  purple: {
    name: ['Purple', 'جامنی'],
    light: { primary: '#5B3E96', primaryLight: '#7D5FBE', accent: '#C9963B', background: '#F7F4FB', cardElevated: '#FBF9FD' },
    dark: { primary: '#9061F9', primaryLight: '#5B3E96', accent: '#F5CC5E' },
  },
  maroon: {
    name: ['Maroon', 'میرون'],
    light: { primary: '#8C2F45', primaryLight: '#B24A62', accent: '#C4923F', background: '#FBF4F3', cardElevated: '#FDF9F8' },
    dark: { primary: '#E0567A', primaryLight: '#8C2F45', accent: '#F0C674' },
  },
  brown: {
    name: ['Brown', 'بھورا'],
    light: { primary: '#7A4E2D', primaryLight: '#A06C44', accent: '#C08A2B', background: '#F8F1E7', cardElevated: '#FCF8F2' },
    dark: { primary: '#C2763A', primaryLight: '#7A4E2D', accent: '#F2C879' },
  },
} satisfies Record<string, { name: [english: string, urdu: string]; light: ThemeColors; dark: ThemeColors }>;

export type ThemeName = keyof typeof THEMES;

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

export function isThemeName(value: unknown): value is ThemeName {
  return THEME_NAMES.some((name) => name === value);
}

export function themeLabel(name: ThemeName): [english: string, urdu: string] {
  const [english, urdu] = THEMES[name].name;
  return [english, urdu];
}

export function getPalette(name: ThemeName, scheme: 'light' | 'dark'): Palette {
  const colors: ThemeColors = THEMES[name][scheme];
  return { ...Colors[scheme], tint: colors.primary, slider: colors.primary, ...colors };
}

/** Rows holding the menu are not mirrored on an Urdu phone, so it stays on the side the user chose. */
export const NotMirrored: ViewStyle = Platform.OS === 'web' ? {} : { direction: 'ltr' };

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
