import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  AppState,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { useDrawer } from '@/components/common/drawer-context';
import { PrayerCard } from '@/components/prayer/prayer-card';
import {
  AppSettings,
  storageService,
  SavedLocation,
  PrayerNotificationPrefs,
} from '@/services/storage-service';
import { performLocalAlarmScheduling, setPrayed } from '@/services/notification-service';
import { markAppReady } from '@/services/notification-handler';
import { NAMES } from '@/data/names';
import { dayNumber, defaultHijriAdjust, formatHijri, RAMADAN, toHijri } from '@/services/hijri';
import { useJournal } from '@/services/journal';
import { followPhone } from '@/services/location-service';
import { formatTime, getNextPrayer, getPrayerTimes, PrayerKey, todayAt } from '@/services/prayer-times';

const SHORTCUTS = [
  { label: 'Quran', icon: 'book', route: '/(main)/quran' },
  { label: 'Tracker', icon: 'checkmark-done', route: '/(main)/tracker' },
  { label: 'Tasbih', icon: 'finger-print', route: '/(main)/tasbih' },
  { label: 'Duas', icon: 'heart', route: '/(main)/duas' },
  { label: 'Qibla', icon: 'compass', route: '/(main)/qibla' },
] as const;

interface PrayerInfo {
  key: PrayerKey;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  isFajr?: boolean;
}

const PRAYERS: PrayerInfo[] = [
  { key: 'fajr', name: 'Fajr', icon: 'moon', isFajr: true },
  { key: 'dhuhr', name: 'Dhuhr', icon: 'sunny' },
  { key: 'asr', name: 'Asr', icon: 'partly-sunny' },
  { key: 'maghrib', name: 'Maghrib', icon: 'cloudy-night' },
  { key: 'isha', name: 'Isha', icon: 'moon-outline' },
];

export default function HomeScreen() {
  const { toggleDrawer } = useDrawer();
  const colorScheme = useAppColorScheme();
  const theme = Colors[colorScheme];

  const [location, setLocation] = useState<SavedLocation | null>(null);
  const [prefs, setPrefs] = useState<PrayerNotificationPrefs | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const journal = useJournal();

  const loadData = async () => {
    const [loc, notifPrefs, appSettings] = await Promise.all([
      storageService.getLocation(),
      storageService.getNotificationPrefs(),
      storageService.getSettings(),
    ]);
    setLocation(loc);
    setPrefs(notifPrefs);
    setSettings(appSettings);
    setNow(new Date());
    await performLocalAlarmScheduling();
  };

  const refresh = async () => {
    await loadData();
    if (await followPhone()) await loadData();
  };

  useFocusEffect(
    useCallback(() => {
      markAppReady();
      void refresh();
      const timer = setInterval(() => setNow(new Date()), 30_000);
      // Coming back to the app after travelling must pick up the new place.
      const appState = AppState.addEventListener('change', (s) => {
        if (s === 'active') void refresh();
      });
      return () => {
        clearInterval(timer);
        appState.remove();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const handleToggleNotification = async (prayer: PrayerKey, value: boolean) => {
    if (!prefs) return;
    const updated = {
      ...prefs,
      [prayer]: { ...prefs[prayer], enabled: value },
    };
    setPrefs(updated);
    await storageService.saveNotificationPrefs(updated);
    await performLocalAlarmScheduling();
  };

  const handleVolumeChange = async (prayer: PrayerKey, value: number) => {
    if (!prefs) return;
    const updated = {
      ...prefs,
      [prayer]: { ...prefs[prayer], volume: value },
    };
    setPrefs(updated);
    await storageService.saveNotificationPrefs(updated);
    await performLocalAlarmScheduling();
  };

  const today = location && settings ? getPrayerTimes(location, settings, 1, now)[0] : null;
  const next = location && settings ? getNextPrayer(location, settings, now) : null;
  const minutesLeft = next ? Math.ceil((next.at.getTime() - now.getTime()) / 60_000) : 0;
  const timeLeft =
    minutesLeft >= 60 ? `${Math.floor(minutesLeft / 60)} h ${minutesLeft % 60} min` : `${minutesLeft} min`;

  const day = dayNumber(location ? todayAt(location.tz, now) : now);
  const hijri = location
    ? toHijri(day, settings?.hijriAdjust ?? defaultHijriAdjust(location.countryCode))
    : null;
  const prayedToday = (today && journal.prayed[today.dateKey]) ?? [];
  const [nameArabic, nameRoman, nameUrdu, nameEnglish] = NAMES[day % NAMES.length];

  const dateStr = now.toLocaleDateString('en-US', {
    timeZone: location?.tz,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.primary, ...Shadows.lg }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={toggleDrawer}
            style={styles.hamburger}
            activeOpacity={0.7}
          >
            <Ionicons name="menu" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit>{location?.city ?? 'Loading...'}</Text>
            <Text style={styles.headerSubtitle}>{dateStr}</Text>
            {hijri && <Text style={styles.headerSubtitle}>{formatHijri(hijri)}</Text>}
          </View>
          <View style={styles.headerRight}>
            <Ionicons name="location" size={18} color="#FFFFFF90" />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >
        <View
          style={[
            styles.infoBanner,
            { backgroundColor: theme.accent + '15', borderColor: theme.accent + '30' },
          ]}
        >
          <Ionicons name="time" size={22} color={theme.accent} />
          <Text style={[styles.infoText, { color: theme.text }]}>
            {next && location
              ? `${PRAYERS.find((p) => p.key === next.key)?.name} in ${timeLeft}, at ${formatTime(next.at, location.tz)}`
              : ' '}
          </Text>
        </View>

        <View style={styles.shortcuts}>
          {SHORTCUTS.map((s) => (
            <TouchableOpacity
              key={s.route}
              style={styles.shortcut}
              onPress={() => router.push(s.route)}
              activeOpacity={0.7}
              accessibilityRole="button"
            >
              <View style={[styles.shortcutIcon, { backgroundColor: theme.primary + '18' }]}>
                <Ionicons name={s.icon} size={24} color={theme.primary} />
              </View>
              <Text style={[styles.shortcutText, { color: theme.text }]}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {hijri?.month === RAMADAN && today && location && (
          <View style={[styles.infoBanner, { backgroundColor: theme.card, borderColor: theme.accent }]}>
            <Ionicons name="moon" size={22} color={theme.accent} />
            <Text style={[styles.infoText, { color: theme.text }]}>
              {`Ramadan ${hijri.day}: sehri ends ${formatTime(today.fajr, location.tz)}, iftar ${formatTime(today.maghrib, location.tz)}`}
            </Text>
          </View>
        )}

        {today?.isFriday && (
          <TouchableOpacity
            style={[styles.infoBanner, { backgroundColor: theme.card, borderColor: theme.primary }]}
            onPress={() => router.push('/(main)/read?surah=18')}
            activeOpacity={0.7}
          >
            <Ionicons name="book" size={22} color={theme.primary} />
            <Text style={[styles.infoText, { color: theme.text }]}>
              {"Jumu'ah Mubarak. Recite or listen to Surah Al-Kahf today."}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={theme.primary} />
          </TouchableOpacity>
        )}

        {prefs &&
          PRAYERS.map((prayer) => (
            <PrayerCard
              key={prayer.key}
              name={prayer.name}
              time={today && location ? formatTime(today[prayer.key], location.tz) : '--:--'}
              icon={prayer.icon}
              isFajr={prayer.isFajr}
              notificationEnabled={prefs[prayer.key].enabled}
              volume={prefs[prayer.key].volume}
              prayed={prayedToday.includes(prayer.key)}
              onTogglePrayed={
                today && today[prayer.key] <= now
                  ? (val) => setPrayed(today.dateKey, prayer.key, val)
                  : undefined
              }
              onToggleNotification={(val) => handleToggleNotification(prayer.key, val)}
              onVolumeChange={(val) => handleVolumeChange(prayer.key, val)}
            />
          ))}

        <View style={[styles.nameCard, { backgroundColor: theme.card, borderColor: theme.borderLight }]}>
          <Text style={[styles.nameLabel, { color: theme.textSecondary }]}>{"Today's name of Allah"}</Text>
          <Text style={[styles.nameArabic, { color: theme.primary }]}>{nameArabic}</Text>
          <Text style={[styles.infoText, styles.nameText, { color: theme.text }]}>
            {nameRoman}: {nameEnglish}
          </Text>
          <Text style={[styles.nameUrdu, { color: theme.textSecondary }]}>{nameUrdu}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingTop: 54,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    borderBottomLeftRadius: BorderRadius.xl,
    borderBottomRightRadius: BorderRadius.xl,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center' },
  hamburger: { padding: Spacing.sm, marginLeft: -Spacing.sm },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerSubtitle: { fontSize: 13, color: '#FFFFFFB0', marginTop: 2 },
  headerRight: { padding: Spacing.sm },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  shortcuts: { flexDirection: 'row', marginBottom: Spacing.lg },
  shortcut: { flex: 1, alignItems: 'center', gap: Spacing.xs },
  shortcutIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  shortcutText: { fontSize: 13, fontWeight: '600' },
  nameCard: { alignItems: 'center', padding: Spacing.lg, borderRadius: BorderRadius.md, borderWidth: 1 },
  nameLabel: { fontSize: 13 },
  nameArabic: { fontSize: 32, lineHeight: 58 },
  nameText: { flex: 0, textAlign: 'center' },
  nameUrdu: { fontSize: 17, lineHeight: 30 },
  infoText: { flex: 1, fontSize: 15, fontWeight: '600', lineHeight: 21 },
});
