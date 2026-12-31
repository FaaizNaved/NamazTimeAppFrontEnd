import React from 'react';
import { useRouter } from 'expo-router';
import { SettingItem, SettingsPage } from '@/components/settings/settings-ui';
import { useTranslate } from '@/contexts/language-context';
import { useAppSettings } from '@/hooks/use-app-settings';

export default function SettingsScreen() {
  const router = useRouter();
  const t = useTranslate();
  const { location } = useAppSettings();

  return (
    <SettingsPage title={t('Settings', 'ترتیبات')}>
      <SettingItem
        icon="language"
        label={t('Language', 'زبان')}
        subtitle={t('Urdu, English or both', 'اردو، انگریزی یا دونوں')}
        onPress={() => router.push('/(main)/settings/language')}
      />
      <SettingItem
        icon="color-palette"
        label={t('Theme and menu', 'تھیم اور مینو')}
        subtitle={t('Colours, dark mode, menu side', 'رنگ، ڈارک موڈ، مینو کی جگہ')}
        onPress={() => router.push('/(main)/settings/appearance')}
      />
      <SettingItem
        icon="location"
        label={t('Location', 'مقام')}
        subtitle={
          location
            ? `${location.city}${location.auto ? ` (${t('follows your GPS', 'جی پی ایس کے مطابق')})` : ''}`
            : t('Update your city for accurate prayer times.', 'نماز کے درست اوقات کے لیے اپنا شہر بدلیں۔')
        }
        onPress={() => router.push('/location-setup')}
      />
      <SettingItem
        icon="time"
        label={t('Prayer times', 'نماز کے اوقات')}
        subtitle={t('Asr time, match your masjid', 'عصر کا وقت، اپنی مسجد سے ملائیں')}
        onPress={() => router.push('/(main)/settings/prayer-times')}
      />
      <SettingItem
        icon="notifications"
        label={t('Adhan and reminders', 'اذان اور یاد دہانی')}
        subtitle={t('Adhan on or off, test, reminders', 'اذان آن یا آف، آزمائش، یاد دہانی')}
        onPress={() => router.push('/(main)/settings/adhan')}
      />
      <SettingItem
        icon="people"
        label={t("Jumu'ah", 'جمعہ')}
        subtitle={t('Masjid time, Surah Al-Kahf', 'مسجد کا وقت، سورۃ الکہف')}
        onPress={() => router.push('/(main)/settings/jumuah')}
      />
      <SettingItem
        icon="information-circle"
        label={t('About the app', 'ایپ کے بارے میں')}
        subtitle={t('Version, sources, contact', 'ورژن، ماخذ، رابطہ')}
        onPress={() => router.push('/(main)/settings/app-info')}
      />
    </SettingsPage>
  );
}
