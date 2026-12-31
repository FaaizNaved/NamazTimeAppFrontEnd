import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { SettingItem, SettingsPage, SettingsTitle } from '@/components/settings/settings-ui';
import { useTranslate } from '@/contexts/language-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { appVersion } from '@/utils/runtime';

export default function AppInfoSettings() {
  const router = useRouter();
  const theme = useAppColors();
  const t = useTranslate();

  return (
    <SettingsPage title={t('About the app', 'ایپ کے بارے میں')}>
      <SettingItem
        icon="people"
        label={t('About Us', 'ہمارے بارے میں')}
        onPress={() => router.push('/(main)/about')}
      />
      <SettingItem
        icon="information-circle"
        label={t('App Version', 'ایپ کا ورژن')}
        subtitle={appVersion}
      />
      <SettingsTitle>{t('Sources', 'ماخذ')}</SettingsTitle>
      <Text style={[styles.sources, { color: theme.textSecondary }]}>
        Quran text: Tanzil Project (tanzil.net). Urdu: Fateh Muhammad Jalandhry, read by Shamshad
        Ali Khan. English: Saheeh International, read by Ibrahim Walk. Recitation: Mishary Alafasy.
        Duas: Hisn al-Muslim. City data: GeoNames (CC BY 4.0).
      </Text>
    </SettingsPage>
  );
}

const styles = StyleSheet.create({ sources: { fontSize: 13, lineHeight: 20 } });
