import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import { countStreak, QAZA_KEYS, QazaKey, updateJournal, useJournal } from '@/services/journal';
import { setPrayed } from '@/services/notification-service';
import { dateKeyOf, getPrayerTimes, PRAYER_KEYS, todayAt } from '@/services/prayer-times';
import { AppSettings, SavedLocation, storageService } from '@/services/storage-service';

const NAMES: Record<QazaKey, string> = {
  fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha', witr: 'Witr',
};
const DAYS_SHOWN = 7;

export default function TrackerScreen() {
  const theme = Colors[useAppColorScheme()];
  const journal = useJournal();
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
      <ScreenHeader title="Namaz Tracker" subtitle="Kept only on this phone" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[...card, styles.streak]}>
          <Ionicons name="flame" size={36} color={theme.accent} />
          <View>
            <Text style={[styles.streakNumber, { color: theme.text }]}>
              {streak} {streak === 1 ? 'day' : 'days'}
            </Text>
            <Text style={{ color: theme.textSecondary }}>in a row with all five prayers</Text>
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
                accessibilityLabel={`${d.toDateString()}, ${done} of 5 prayed`}
              >
                <Text style={[styles.dayName, { color: theme.textSecondary }]}>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]}
                </Text>
                <Text style={[styles.dayCount, { color: theme.text }]}>
                  {journal.excused.includes(dateKeyOf(d)) ? '–' : `${done}/5`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.section, { color: theme.text }]}>
          {selected === 0 ? 'Today' : day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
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
                accessibilityLabel={NAMES[p]}
              >
                <Ionicons
                  name={done ? 'checkmark-circle' : 'ellipse-outline'}
                  size={28}
                  color={done ? theme.success : theme.textMuted}
                />
                <Text style={[styles.rowText, { color: theme.text }]}>{NAMES[p]}</Text>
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
              Excused day (for women): does not break the streak
            </Text>
          </TouchableOpacity>
          {canCount && (
            <TouchableOpacity
              style={[styles.button, { backgroundColor: theme.primary }]}
              onPress={() => addQaza(Object.fromEntries(missed.map((p) => [p, 1])), key)}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>Add {missed.length} missed to qaza</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={[styles.section, { color: theme.text }]}>Qaza namaz to make up</Text>
        <View style={card}>
          {QAZA_KEYS.map((k) => (
            <View key={k} style={styles.row}>
              <Text style={[styles.rowText, { color: theme.text }]}>{NAMES[k]}</Text>
              {smallButton('remove', `One ${NAMES[k]} qaza prayed`, () => addQaza({ [k]: -1 }))}
              <Text style={[styles.qaza, { color: theme.text }]}>{journal.qaza[k] ?? 0}</Text>
              {smallButton('add', `Add one ${NAMES[k]} qaza`, () => addQaza({ [k]: 1 }))}
            </View>
          ))}
          <Text style={[styles.note, { color: theme.textSecondary }]}>
            Tap minus each time you make one up. For a longer time missed, add it all at once:
          </Text>
          <View style={styles.bulk}>
            {([['1 month', 30], ['1 year', 354]] as const).map(([label, n]) => (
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
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  card: { padding: Spacing.lg, borderRadius: BorderRadius.md, borderWidth: 1, marginBottom: Spacing.lg },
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
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  small: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  qaza: { minWidth: 52, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  bulk: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.md },
  bulkButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.lg, borderWidth: 1, borderRadius: BorderRadius.full },
  bulkText: { fontSize: 15, fontWeight: '600' },
});
