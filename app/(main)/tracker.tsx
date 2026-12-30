import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { PRAYER_KEYS, prayerLabel } from '@/constants/prayers';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useLanguage, useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import { countStreak, QAZA_KEYS, QazaKey, updateJournal, useJournal } from '@/services/journal';
import { setPrayed } from '@/services/notification-service';
import { dateKeyOf, getPrayerTimes, todayAt } from '@/services/prayer-times';
import { AppSettings, SavedLocation, storageService } from '@/services/storage-service';

const WEEKDAYS = [['Sun', 'اتوار'], ['Mon', 'پیر'], ['Tue', 'منگل'], ['Wed', 'بدھ'], ['Thu', 'جمعرات'], ['Fri', 'جمعہ'], ['Sat', 'ہفتہ']];
const DAYS_SHOWN = 7;

export default function TrackerScreen() {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const { language } = useLanguage();
  const journal = useJournal();
  const nameOf = (key: QazaKey) => (key === 'witr' ? t('Witr', 'وتر') : prayerLabel(key, t));
  const [place, setPlace] = useState<{ location: SavedLocation; settings: AppSettings; now: Date } | null>(null);
  const [selected, setSelected] = useState(0);

  useFocusEffect(
    useCallback(() => {
      void Promise.all([storageService.getLocation(), storageService.getSettings()]).then(
        ([location, settings]) => location && setPlace({ location, settings, now: new Date() })
      );
    }, [])
  );
  if (!place) return null;

  const today = todayAt(place.location.tz, place.now);
  const dayAgo = (n: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n, 12);
  const times = getPrayerTimes(place.location, place.settings, 1, place.now)[0];
  const streak = countStreak(Array.from({ length: 400 }, (_, i) => dateKeyOf(dayAgo(i))), journal);

  const day = dayAgo(selected);
  const key = dateKeyOf(day);
  const prayed = journal.prayed[key] ?? [];
  const excused = journal.excused.includes(key);
  const missed = PRAYER_KEYS.filter((p) => !prayed.includes(p));
  const canCount = selected > 0 && missed.length > 0 && !excused && !journal.counted.includes(key);

  const addQaza = (add: Partial<Record<QazaKey, number>>, counted?: string) =>
    updateJournal((j) => ({
      qaza: Object.fromEntries(
        QAZA_KEYS.map((k) => [k, Math.max(0, (j.qaza[k] ?? 0) + (add[k] ?? 0))])
      ),
      ...(counted && { counted: [...j.counted, counted] }),
    }));

  const card = [styles.card, { backgroundColor: theme.card, borderColor: theme.borderLight }];
  const smallButton = (icon: 'add' | 'remove', label: string, onPress: () => void) => (
    <TouchableOpacity
      style={[styles.small, { borderColor: theme.primary }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={20} color={theme.primary} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title={t('Namaz Tracker', 'نماز ٹریکر')} subtitle={t('Kept only on this phone', 'صرف اس فون پر محفوظ')} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[...card, styles.streak]}>
          <Ionicons name="flame" size={36} color={theme.accent} />
          <View style={styles.flex}>
            <Text style={[styles.streakNumber, { color: theme.text }]}>
              {t(`${streak} ${streak === 1 ? 'day' : 'days'}`, `${streak} دن`)}
            </Text>
            <Text style={{ color: theme.textSecondary }}>
              {t('in a row with all five prayers', 'مسلسل پانچوں نمازیں')}
            </Text>
          </View>
        </View>

        <View style={styles.week}>
          {Array.from({ length: DAYS_SHOWN }, (_, i) => DAYS_SHOWN - 1 - i).map((n) => {
            const d = dayAgo(n);
            const done = journal.prayed[dateKeyOf(d)]?.length ?? 0;
            return (
              <TouchableOpacity
                key={n}
                style={[
                  styles.day,
                  {
                    backgroundColor: done === 5 ? theme.success + '30' : theme.card,
                    borderColor: n === selected ? theme.primary : theme.borderLight,
                  },
                ]}
                onPress={() => setSelected(n)}
                accessibilityRole="button"
                accessibilityState={{ selected: n === selected }}
                accessibilityLabel={`${d.toDateString()}, ${t(`${done} of 5 prayed`, `5 میں سے ${done} پڑھیں`)}`}
              >
                <Text style={[styles.dayName, { color: theme.textSecondary }]}>
                  {WEEKDAYS[d.getDay()][language === 'ur' ? 1 : 0]}
                </Text>
                <Text style={[styles.dayCount, { color: theme.text }]}>
                  {journal.excused.includes(dateKeyOf(d)) ? '–' : `${done}/5`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.section, { color: theme.text }]}>
          {selected === 0
            ? t('Today', 'آج')
            : day.toLocaleDateString(language === 'ur' ? 'ur-PK' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
        <View style={card}>
          {PRAYER_KEYS.map((p) => {
            const done = prayed.includes(p);
            const early = selected === 0 && times[p] > place.now;
            return (
              <TouchableOpacity
                key={p}
                style={[styles.row, { opacity: early ? 0.4 : 1 }]}
                disabled={early}
                onPress={() => setPrayed(key, p, !done)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done, disabled: early }}
                accessibilityLabel={nameOf(p)}
              >
                <Ionicons
                  name={done ? 'checkmark-circle' : 'ellipse-outline'}
                  size={28}
                  color={done ? theme.success : theme.textMuted}
                />
                <Text style={[styles.rowText, { color: theme.text }]}>{nameOf(p)}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={styles.row}
            onPress={() =>
              updateJournal((j) => ({
                excused: excused ? j.excused.filter((d) => d !== key) : [...j.excused, key],
              }))
            }
            accessibilityRole="checkbox"
            accessibilityState={{ checked: excused }}
          >
            <Ionicons
              name={excused ? 'checkbox' : 'square-outline'}
              size={24}
              color={excused ? theme.primary : theme.textMuted}
            />
            <Text style={[styles.note, { color: theme.textSecondary }]}>
              {t(
                'Excused day (for women): does not break the streak.',
                'عذر کا دن (خواتین کے لیے): تسلسل نہیں ٹوٹتا۔'
              )}
            </Text>
          </TouchableOpacity>
          {canCount && (
            <TouchableOpacity
              style={[styles.button, { backgroundColor: theme.primary }]}
              onPress={() => addQaza(Object.fromEntries(missed.map((p) => [p, 1])), key)}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>
                {t(`Add ${missed.length} missed to qaza`, `${missed.length} چھوٹی نمازیں قضا میں شامل کریں`)}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={[styles.section, { color: theme.text }]}>
          {t('Qaza namaz to make up', 'قضا نمازیں')}
        </Text>
        <View style={card}>
          {QAZA_KEYS.map((k) => (
            <View key={k} style={styles.row}>
              <Text style={[styles.rowText, { color: theme.text }]}>{nameOf(k)}</Text>
              {smallButton('remove', `${nameOf(k)}: ${t('one qaza prayed', 'ایک قضا پڑھ لی')}`, () => addQaza({ [k]: -1 }))}
              <Text style={[styles.qaza, { color: theme.text }]}>{journal.qaza[k] ?? 0}</Text>
              {smallButton('add', `${nameOf(k)}: ${t('add one qaza', 'ایک قضا بڑھائیں')}`, () => addQaza({ [k]: 1 }))}
            </View>
          ))}
          <Text style={[styles.note, { color: theme.textSecondary }]}>
            {t(
              'Tap minus each time you make one up. For a longer time missed, add it all at once.',
              'ہر قضا پڑھنے پر منفی دبائیں۔ زیادہ عرصے کی قضا ایک ساتھ شامل کریں۔'
            )}
          </Text>
          <View style={styles.bulk}>
            {([[t('1 month', '1 مہینہ'), 30], [t('1 year', '1 سال'), 354]] as const).map(([label, n]) => (
              <React.Fragment key={label}>
                {([1, -1] as const).map((sign) => (
                  <TouchableOpacity
                    key={sign}
                    style={[styles.bulkButton, { borderColor: theme.primary }]}
                    onPress={() => addQaza(Object.fromEntries(QAZA_KEYS.map((k) => [k, n * sign])))}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.bulkText, { color: theme.primary }]}>
                      {sign > 0 ? '+' : '−'} {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </React.Fragment>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  card: { padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1, marginBottom: Spacing.lg },
  streak: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  streakNumber: { fontSize: 26, fontWeight: '700' },
  week: { flexDirection: 'row', gap: Spacing.xs, marginBottom: Spacing.lg },
  day: { flex: 1, alignItems: 'center', paddingVertical: Spacing.md, borderWidth: 2, borderRadius: BorderRadius.sm },
  dayName: { fontSize: 12 },
  dayCount: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  section: { fontSize: 18, fontWeight: '700', marginBottom: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 48 },
  rowText: { flex: 1, fontSize: 17, fontWeight: '600' },
  note: { flexShrink: 1, fontSize: 14, lineHeight: 20 },
  button: { alignItems: 'center', paddingVertical: 14, borderRadius: BorderRadius.md, marginTop: Spacing.sm },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  small: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  qaza: { minWidth: 52, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  bulk: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.md },
  bulkButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.lg, borderWidth: 1, borderRadius: BorderRadius.full },
  bulkText: { fontSize: 15, fontWeight: '600' },
});
