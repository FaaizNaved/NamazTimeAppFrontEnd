import React from 'react';
import { DropdownPicker } from '@/components/common/dropdown-picker';
import { SettingsPage, SwitchRow } from '@/components/settings/settings-ui';
import { useTranslate } from '@/contexts/language-context';
import { useAppSettings } from '@/hooks/use-app-settings';

/** 12:00 to 3:00 PM, every 5 minutes. */
const JUMUAH_TIMES = Array.from({ length: 37 }, (_, i) => {
  const minutes = 12 * 60 + i * 5;
  const h = Math.floor(minutes / 60);
  const m = String(minutes % 60).padStart(2, '0');
  return { value: `${h}:${m}`, label: `${h > 12 ? h - 12 : h}:${m} PM` };
});

export default function JumuahSettings() {
  const t = useTranslate();
  const { settings, change } = useAppSettings();
  const DHUHR_TIME = t('Same as Dhuhr time', 'ظہر کے وقت پر');

  return (
    <SettingsPage title={t("Jumu'ah", 'جمعہ')}>
      {settings && (
        <>
          <SwitchRow
            label={t('Surah Al-Kahf reminder', 'سورۃ الکہف کی یاد دہانی')}
            subtitle={t("Every Friday, 20 minutes before Jumu'ah.", 'ہر جمعہ، نمازِ جمعہ سے 20 منٹ پہلے۔')}
            value={settings.jumuahReminder}
            onChange={(on) => change({ jumuahReminder: on })}
          />
          <DropdownPicker
            label={t("Jumu'ah at your masjid", 'آپ کی مسجد میں جمعہ')}
            placeholder=""
            items={[DHUHR_TIME, ...JUMUAH_TIMES.map((time) => time.label)]}
            selectedValue={
              JUMUAH_TIMES.find((time) => time.value === settings.jumuahTime)?.label ?? DHUHR_TIME
            }
            onSelect={(v) => change({ jumuahTime: JUMUAH_TIMES.find((time) => time.label === v)?.value })}
          />
        </>
      )}
    </SettingsPage>
  );
}
