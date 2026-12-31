import React from 'react';
import { ChoiceRow, SettingsPage } from '@/components/settings/settings-ui';
import { useLanguage, useTranslate } from '@/contexts/language-context';
import { Language } from '@/services/language';

// Always in both languages, so anyone can find their own.
const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'ur', label: 'صرف اردو · Urdu only' },
  { value: 'en', label: 'English only · صرف انگریزی' },
  { value: 'both', label: 'Urdu and English · اردو اور انگریزی' },
];

export default function LanguageSettings() {
  const t = useTranslate();
  const { language, setLanguage } = useLanguage();

  return (
    <SettingsPage title={t('Language', 'زبان')}>
      {LANGUAGES.map(({ value, label }) => (
        <ChoiceRow
          key={value}
          label={label}
          selected={language === value}
          onPress={() => void setLanguage(value)}
        />
      ))}
    </SettingsPage>
  );
}
