import React, { useCallback, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useLanguage, useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import {
  dayFromNumber,
  dayNumber,
  defaultHijriAdjust,
  formatHijri,
  fromHijri,
  hijriMonthLength,
  RAMADAN,
  toHijri,
  upcomingEvents,
} from '@/services/hijri';
import { formatTime, getPrayerTimes, todayAt } from '@/services/prayer-times';
import { AppSettings, SavedLocation, storageService } from '@/services/storage-service';

const COLUMNS: [english: string, urdu: string][] = [
  ['Day', 'دن'], ['Date', 'تاریخ'], ['Sehri ends', 'ختم سحری'], ['Iftar', 'افطار'],
];

export default function CalendarScreen() {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const { language } = useLanguage();
  const shortDate = (day: number) =>
    dayFromNumber(day).toLocaleDateString(language === 'ur' ? 'ur-PK' : 'en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  const [location, setLocation] = useState<SavedLocation | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [showRamadan, setShowRamadan] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void storageService.getLocation().then(setLocation);
      void storageService.getSettings().then(setSettings);
    }, [])
  );
  if (!location || !settings) return null;

  const adjust = settings.hijriAdjust ?? defaultHijriAdjust(location.countryCode);
  const today = dayNumber(todayAt(location.tz));
  const hijri = toHijri(today, adjust);
  if (!hijri) return null;

  const change = async (by: number) =>
    setSettings(await storageService.saveSettings({ hijriAdjust: Math.max(-3, Math.min(3, adjust + by)) }));

  const ramadanYear = hijri.month > RAMADAN ? hijri.year + 1 : hijri.year;
  const ramadanStart = fromHijri({ year: ramadanYear, month: RAMADAN, day: 1 }, adjust);
  const ramadan = () =>
    getPrayerTimes(location, settings, hijriMonthLength(ramadanYear, RAMADAN), dayFromNumber(ramadanStart)).map(
      (d, i) => ({
        n: i + 1,
        date: shortDate(ramadanStart + i),
        sehri: formatTime(d.fajr, location.tz),
        iftar: formatTime(d.maghrib, location.tz),
      })
    );

  const share = () =>
    Share.share({
      message: [
        `${t(`Ramadan ${ramadanYear}`, `رمضان ${ramadanYear}`)}, ${location.city} (${t('dates depend on the moon', 'تاریخیں چاند پر منحصر ہیں')})`,
        COLUMNS.map((c) => t(...c)).join(' | '),
        ...ramadan().map((r) => `${r.n} · ${r.date} · ${r.sehri} · ${r.iftar}`),
      ].join('\n'),
    });

  const card = [styles.card, { backgroundColor: theme.card, borderColor: theme.borderLight }];
  const step = (icon: 'add' | 'remove', by: number) => (
    <TouchableOpacity
      style={[styles.small, { borderColor: theme.primary }]}
      onPress={() => change(by)}
      accessibilityRole="button"
      accessibilityLabel={by > 0 ? t('One day later', 'ایک دن بعد') : t('One day earlier', 'ایک دن پہلے')}
    >
      <Ionicons name={icon} size={20} color={theme.primary} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title={t('Islamic Calendar', 'اسلامی کیلنڈر')} subtitle={location.city} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={card}>
          <Text style={[styles.today, { color: theme.primary }]}>{formatHijri(hijri, t)}</Text>
          <Text style={[styles.center, { color: theme.textSecondary }]}>{shortDate(today)}</Text>
          <View style={styles.adjust}>
            {step('remove', -1)}
            <Text style={[styles.adjustText, { color: theme.textSecondary }]}>
              {t('Not the date your masjid announced? Move it by a day.', 'آپ کی مسجد کی تاریخ مختلف ہے؟ ایک دن آگے پیچھے کریں۔')}
            </Text>
            {step('add', 1)}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={() => setShowRamadan(!showRamadan)}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {showRamadan
              ? t('Hide Ramadan times', 'رمضان کے اوقات چھپائیں')
              : t(`Ramadan ${ramadanYear} sehri and iftar times`, `رمضان ${ramadanYear} سحری و افطار کے اوقات`)}
          </Text>
        </TouchableOpacity>
        {showRamadan && (
          <View style={card}>
            <View style={styles.row}>
              {COLUMNS.map((c) => (
                <Text key={c[0]} style={[styles.cell, styles.bold, { color: theme.text }]}>{t(...c)}</Text>
              ))}
            </View>
            {ramadan().map((r) => (
              <View key={r.n} style={[styles.row, { borderTopColor: theme.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
                {[r.n, r.date, r.sehri, r.iftar].map((v, i) => (
                  <Text key={i} style={[styles.cell, { color: theme.text }]}>{v}</Text>
                ))}
              </View>
            ))}
            <TouchableOpacity style={styles.share} onPress={share} accessibilityRole="button">
              <Ionicons name="share-social" size={20} color={theme.primary} />
              <Text style={[styles.bold, { color: theme.primary }]}>{t('Share this timetable', 'یہ اوقات شیئر کریں')}</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={[styles.section, { color: theme.text }]}>{t('Coming up', 'آنے والے دن')}</Text>
        {upcomingEvents(today, adjust).map((e) => (
          <View key={e.name[0]} style={[...card, styles.event]}>
            <View style={styles.flex}>
              <Text style={[styles.eventName, { color: theme.text }]}>{t(...e.name)}</Text>
              <Text style={{ color: theme.textSecondary }}>
                {shortDate(e.day)} · {formatHijri(toHijri(e.day, adjust)!, t)}
              </Text>
            </View>
            <Text style={[styles.bold, { color: theme.primary }]}>
              {e.day === today
                ? t('Today', 'آج')
                : e.day === today + 1
                  ? t('Tomorrow', 'کل')
                  : t(`${e.day - today} days`, `${e.day - today} دن`)}
            </Text>
          </View>
        ))}
        <Text style={[styles.adjustText, { color: theme.textSecondary }]}>
          {t(
            'Dates are calculated and can move by a day with the moon. Fasting on Mondays and Thursdays is also Sunnah.',
            'تاریخیں حساب سے ہیں اور چاند کے مطابق ایک دن بدل سکتی ہیں۔ پیر اور جمعرات کا روزہ بھی سنت ہے۔'
          )}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  card: { padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1, marginBottom: Spacing.md },
  today: { fontSize: 26, fontWeight: '700', textAlign: 'center' },
  center: { textAlign: 'center', marginTop: 2 },
  adjust: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginTop: Spacing.lg },
  adjustText: { flex: 1, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  small: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  button: { alignItems: 'center', padding: 14, borderRadius: BorderRadius.md, marginBottom: Spacing.md },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  row: { flexDirection: 'row', paddingVertical: Spacing.sm },
  cell: { flex: 1, fontSize: 14 },
  bold: { fontSize: 14, fontWeight: '700' },
  share: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, minHeight: 48, marginTop: Spacing.sm },
  section: { fontSize: 18, fontWeight: '700', marginVertical: Spacing.sm },
  event: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  eventName: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
});
