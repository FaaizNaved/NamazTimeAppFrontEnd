import React from 'react';
import { ChoiceRow, SettingsPage, SettingsTitle } from '@/components/settings/settings-ui';
import { getPalette, THEME_NAMES, themeLabel } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppTheme } from '@/contexts/theme-context';

export default function AppearanceSettings() {
  const t = useTranslate();
  const { themeMode, setThemeMode, colorScheme, themeName, setThemeName, menuSide, setMenuSide } =
    useAppTheme();

  return (
    <SettingsPage title={t('Theme and menu', 'تھیم اور مینو')}>
      <SettingsTitle>{t('Colour', 'رنگ')}</SettingsTitle>
      {THEME_NAMES.map((name) => {
        const { primary, accent } = getPalette(name, colorScheme);
        return (
          <ChoiceRow
            key={name}
            label={t(...themeLabel(name))}
            colors={[primary, accent]}
            selected={themeName === name}
            onPress={() => setThemeName(name)}
          />
        );
      })}

      <SettingsTitle>{t('Light or dark', 'روشن یا ڈارک')}</SettingsTitle>
      <ChoiceRow
        label={t('Light', 'روشن')}
        selected={themeMode === 'light'}
        onPress={() => void setThemeMode('light')}
      />
      <ChoiceRow
        label={t('Dark (black background)', 'ڈارک (سیاہ پس منظر)')}
        selected={themeMode === 'dark'}
        onPress={() => void setThemeMode('dark')}
      />
      <ChoiceRow
        label={t('Same as the phone', 'فون کے مطابق')}
        selected={themeMode === 'system'}
        onPress={() => void setThemeMode('system')}
      />

      <SettingsTitle>{t('Menu side', 'مینو کی جگہ')}</SettingsTitle>
      <ChoiceRow
        label={t('Left', 'بائیں')}
        selected={menuSide === 'left'}
        onPress={() => setMenuSide('left')}
      />
      <ChoiceRow
        label={t('Right', 'دائیں')}
        selected={menuSide === 'right'}
        onPress={() => setMenuSide('right')}
      />
    </SettingsPage>
  );
}
