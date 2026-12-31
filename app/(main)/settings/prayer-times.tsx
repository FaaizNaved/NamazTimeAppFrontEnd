import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DropdownPicker } from '@/components/common/dropdown-picker';
import { SettingsPage } from '@/components/settings/settings-ui';
import { PRAYER_KEYS, PrayerKey, prayerLabel } from '@/constants/prayers';
import { BorderRadius, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { useAppSettings } from '@/hooks/use-app-settings';
import { defaultMadhab, formatTime, getPrayerTimes } from '@/services/prayer-times';

const MOST_MINUTES = 30;

export default function PrayerTimesSettings() {
  const theme = useAppColors();
  const t = useTranslate();
  const { settings, location, change } = useAppSettings();

  const ASR = {
    hanafi: t('Hanafi (later)', 'حنفی (بعد میں)'),
    shafi: t('Shafi, Maliki, Hanbali (earlier)', 'شافعی، مالکی، حنبلی (پہلے)'),
  };
  const today = location && settings ? getPrayerTimes(location, settings)[0] : null;

  const nudge = (key: PrayerKey, by: number) => {
    const minutes = (settings?.adjust[key] ?? 0) + by;
    if (Math.abs(minutes) <= MOST_MINUTES) {
      void change({ adjust: { ...settings?.adjust, [key]: minutes } });
    }
  };

  const nudgeButton = (key: PrayerKey, by: 1 | -1, label: string) => (
    <TouchableOpacity
      style={[styles.button, { borderColor: theme.primary }]}
      onPress={() => nudge(key, by)}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={by > 0 ? 'add' : 'remove'} size={20} color={theme.primary} />
    </TouchableOpacity>
  );

  return (
    <SettingsPage title={t('Prayer times', 'نماز کے اوقات')}>
      {settings && (
        <>
          <DropdownPicker
            label={t('Asr time', 'عصر کا وقت')}
            placeholder=""
            items={Object.values(ASR)}
            selectedValue={ASR[settings.asrMadhab ?? defaultMadhab(location?.countryCode)]}
            onSelect={(v) => change({ asrMadhab: v === ASR.hanafi ? 'hanafi' : 'shafi' })}
          />
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.borderLight }]}>
            <Text style={[styles.label, { color: theme.text }]}>
              {t('Match your masjid', 'اپنی مسجد سے ملائیں')}
            </Text>
            <Text style={[styles.hint, { color: theme.textSecondary }]}>
              {t(
                'Move an adhan by a few minutes if your masjid calls it earlier or later.',
                'اگر آپ کی مسجد میں اذان پہلے یا بعد میں ہوتی ہے تو چند منٹ آگے پیچھے کریں۔'
              )}
            </Text>
            {today &&
              location &&
              PRAYER_KEYS.map((key) => {
                const minutes = settings.adjust[key] ?? 0;
                const name = prayerLabel(key, t);
                return (
                  <View key={key} style={styles.row}>
                    <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
                    <Text style={[styles.time, { color: theme.textSecondary }]}>
                      {formatTime(today[key], location.tz)}
                    </Text>
                    {nudgeButton(key, -1, `${name}: ${t('one minute earlier', 'ایک منٹ پہلے')}`)}
                    <Text style={[styles.minutes, { color: theme.text }]}>
                      {minutes > 0 ? `+${minutes}` : minutes}
                    </Text>
                    {nudgeButton(key, 1, `${name}: ${t('one minute later', 'ایک منٹ بعد')}`)}
                  </View>
                );
              })}
          </View>
        </>
      )}
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1 },
  label: { fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.sm },
  name: { flex: 1, fontSize: 16, fontWeight: '600' },
  time: { fontSize: 15 },
  button: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  minutes: { width: 36, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
