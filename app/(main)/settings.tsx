import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Switch,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { useAppTheme } from '@/contexts/theme-context';
import { useDrawer } from '@/components/common/drawer-context';
import {
  AppSettings,
  SavedLocation,
  storageService,
  ThemeMode,
} from '@/services/storage-service';
import { notificationService, performLocalAlarmScheduling } from '@/services/notification-service';
import { defaultMadhab, formatTime, getPrayerTimes, PRAYER_KEYS, PrayerKey } from '@/services/prayer-times';
import { DropdownPicker } from '@/components/common/dropdown-picker';

const TEST_SECONDS = 15;
const ASR = { hanafi: 'Hanafi (later)', shafi: 'Shafi, Maliki, Hanbali (earlier)' };
const DHUHR_TIME = 'Same as Dhuhr time';
/** 12:00 to 3:00 PM, every 5 minutes. */
const JUMUAH_TIMES = Array.from({ length: 37 }, (_, i) => {
  const minutes = 12 * 60 + i * 5;
  const h = Math.floor(minutes / 60);
  const m = String(minutes % 60).padStart(2, '0');
  return { value: `${h}:${m}`, label: `${h > 12 ? h - 12 : h}:${m} PM` };
});

interface SettingItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  onPress: () => void;
  iconColor?: string;
  danger?: boolean;
}

function SettingItem({ icon, label, subtitle, onPress, iconColor, danger }: SettingItemProps) {
  const colorScheme = useAppColorScheme();
  const theme = Colors[colorScheme];

  return (
    <TouchableOpacity
      style={[
        styles.settingItem,
        {
          backgroundColor: theme.card,
          borderColor: theme.borderLight,
          ...Shadows.sm,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.settingIconContainer,
          {
            backgroundColor: (danger ? theme.error : iconColor ?? theme.primary) + '15',
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={22}
          color={danger ? theme.error : iconColor ?? theme.primary}
        />
      </View>
      <View style={styles.settingTextContainer}>
        <Text
          style={[styles.settingLabel, { color: danger ? theme.error : theme.text }]}
        >
          {label}
        </Text>
        {subtitle && (
          <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
            {subtitle}
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const { toggleDrawer } = useDrawer();
  const router = useRouter();
  const colorScheme = useAppColorScheme();
  const theme = Colors[colorScheme];
  const { themeMode, setThemeMode } = useAppTheme();

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [location, setLocation] = useState<SavedLocation | null>(null);

  useEffect(() => {
    void storageService.getSettings().then(setSettings);
    void storageService.getLocation().then(setLocation);
  }, []);

  const change = async (changes: Partial<AppSettings>) => {
    setSettings(await storageService.saveSettings(changes));
    await performLocalAlarmScheduling();
  };

  const today = location && settings ? getPrayerTimes(location, settings)[0] : null;
  const nudge = (key: PrayerKey, by: number) => {
    const minutes = (settings?.adjust[key] ?? 0) + by;
    if (Math.abs(minutes) <= 30) void change({ adjust: { ...settings?.adjust, [key]: minutes } });
  };

  const handleTestAdhan = async () => {
    const ok = await notificationService.scheduleTestAdhan(TEST_SECONDS);
    Alert.alert(
      ok ? 'Now lock your phone' : 'Notifications are off',
      ok
        ? `The azaan will ring in ${TEST_SECONDS} seconds. If it does not, use "Azaan not ringing?" below.`
        : 'Allow notifications for this app in your phone settings.'
    );
  };

  const handleNotRinging = () => {
    Alert.alert(
      'Azaan not ringing?',
      'Some phones (Xiaomi, Oppo, Vivo, Realme, Samsung) stop alarms to save battery. In the app settings, set Battery to "Unrestricted", allow Autostart, and turn notifications on. Also check that the alarm volume is up.',
      [{ text: 'Close' }, { text: 'Open app settings', onPress: () => Linking.openSettings() }]
    );
  };

  const handleThemeChange = async (mode: ThemeMode) => {
    await setThemeMode(mode);
  };

  const isDarkOn = themeMode === 'dark';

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
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerRight} />
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>APPEARANCE</Text>

        <View
          style={[
            styles.settingItem,
            {
              backgroundColor: theme.card,
              borderColor: theme.borderLight,
              ...Shadows.sm,
            },
          ]}
        >
          <View
            style={[styles.settingIconContainer, { backgroundColor: theme.accent + '15' }]}
          >
            <Ionicons name="moon" size={22} color={theme.accent} />
          </View>
          <View style={styles.settingTextContainer}>
            <Text style={[styles.settingLabel, { color: theme.text }]}>Dark Mode (AMOLED)</Text>
            <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
              Pure black background for OLED screens
            </Text>
          </View>
          <Switch
            value={isDarkOn}
            onValueChange={(on) => handleThemeChange(on ? 'dark' : 'light')}
            trackColor={{ false: theme.sliderTrack, true: theme.primary + '80' }}
            thumbColor={isDarkOn ? theme.primary : theme.textMuted}
          />
        </View>

        <TouchableOpacity
          style={[
            styles.themeChipRow,
            { backgroundColor: theme.card, borderColor: theme.borderLight },
          ]}
          onPress={() => handleThemeChange('system')}
          activeOpacity={0.7}
        >
          <Text style={[styles.themeChipLabel, { color: theme.textSecondary }]}>
            Use system theme
          </Text>
          {themeMode === 'system' && (
            <Ionicons name="checkmark-circle" size={22} color={theme.primary} />
          )}
        </TouchableOpacity>

        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>LOCATION</Text>

        <SettingItem
          icon="location"
          label="Change Location"
          subtitle={
            location
              ? `${location.city}${location.auto ? ' (follows your GPS)' : ''}`
              : 'Update your city for accurate prayer times'
          }
          onPress={() => router.push('/location-setup')}
        />

        {settings && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>AZAAN</Text>
            <DropdownPicker
              label="Asr time"
              placeholder=""
              items={Object.values(ASR)}
              selectedValue={ASR[settings.asrMadhab ?? defaultMadhab(location?.countryCode)]}
              onSelect={(v) => change({ asrMadhab: v === ASR.hanafi ? 'hanafi' : 'shafi' })}
            />
            <View style={[styles.adjustCard, { backgroundColor: theme.card, borderColor: theme.borderLight }]}>
              <Text style={[styles.settingLabel, { color: theme.text }]}>Match your masjid</Text>
              <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
                Move an azaan by a few minutes if your masjid calls it earlier or later
              </Text>
              {today &&
                location &&
                PRAYER_KEYS.map((key) => {
                  const minutes = settings.adjust[key] ?? 0;
                  const name = key[0].toUpperCase() + key.slice(1);
                  return (
                    <View key={key} style={styles.adjustRow}>
                      <Text style={[styles.adjustName, { color: theme.text }]}>{name}</Text>
                      <Text style={[styles.adjustTime, { color: theme.textSecondary }]}>
                        {formatTime(today[key], location.tz)}
                      </Text>
                      <TouchableOpacity
                        style={[styles.adjustButton, { borderColor: theme.primary }]}
                        onPress={() => nudge(key, -1)}
                        accessibilityRole="button"
                        accessibilityLabel={`${name} one minute earlier`}
                      >
                        <Ionicons name="remove" size={20} color={theme.primary} />
                      </TouchableOpacity>
                      <Text style={[styles.adjustMinutes, { color: theme.text }]}>
                        {minutes > 0 ? `+${minutes}` : minutes}
                      </Text>
                      <TouchableOpacity
                        style={[styles.adjustButton, { borderColor: theme.primary }]}
                        onPress={() => nudge(key, 1)}
                        accessibilityRole="button"
                        accessibilityLabel={`${name} one minute later`}
                      >
                        <Ionicons name="add" size={20} color={theme.primary} />
                      </TouchableOpacity>
                    </View>
                  );
                })}
            </View>
            <View
              style={[styles.themeChipRow, { backgroundColor: theme.card, borderColor: theme.borderLight }]}
            >
              <View style={styles.settingTextContainer}>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Have you prayed?</Text>
                <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
                  Reminds you before a prayer time ends, unless you marked it as prayed
                </Text>
              </View>
              <Switch
                value={settings.prayedReminder}
                onValueChange={(on) => change({ prayedReminder: on })}
                trackColor={{ false: theme.sliderTrack, true: theme.primary + '80' }}
                thumbColor={settings.prayedReminder ? theme.primary : theme.textMuted}
              />
            </View>
            <SettingItem
              icon="volume-high"
              label="Test the azaan"
              subtitle={`Rings in ${TEST_SECONDS} seconds, even with the phone locked`}
              onPress={handleTestAdhan}
            />
            <SettingItem
              icon="help-circle"
              label="Azaan not ringing?"
              subtitle="Fix battery and autostart settings"
              onPress={handleNotRinging}
            />

            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{"JUMU'AH"}</Text>
            <View
              style={[styles.themeChipRow, { backgroundColor: theme.card, borderColor: theme.borderLight }]}
            >
              <View style={styles.settingTextContainer}>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Surah Al-Kahf reminder</Text>
                <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
                  {"Every Friday, 20 minutes before Jumu'ah"}
                </Text>
              </View>
              <Switch
                value={settings.jumuahReminder}
                onValueChange={(on) => change({ jumuahReminder: on })}
                trackColor={{ false: theme.sliderTrack, true: theme.primary + '80' }}
                thumbColor={settings.jumuahReminder ? theme.primary : theme.textMuted}
              />
            </View>
            <DropdownPicker
              label="Jumu'ah at your masjid"
              placeholder=""
              items={[DHUHR_TIME, ...JUMUAH_TIMES.map((t) => t.label)]}
              selectedValue={
                JUMUAH_TIMES.find((t) => t.value === settings.jumuahTime)?.label ?? DHUHR_TIME
              }
              onSelect={(v) => change({ jumuahTime: JUMUAH_TIMES.find((t) => t.label === v)?.value })}
            />
          </>
        )}

        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>ABOUT</Text>

        <SettingItem
          icon="information-circle"
          label="App Version"
          subtitle="1.0.0"
          onPress={() => {}}
          iconColor={theme.accent}
        />
        <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
          Quran text: Tanzil Project (tanzil.net). Urdu: Fateh Muhammad Jalandhry, read by Shamshad
          Ali Khan. English: Saheeh International, read by Ibrahim Walk. Recitation: Mishary Alafasy.
          Duas: Hisn al-Muslim. City data: GeoNames (CC BY 4.0).
        </Text>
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
  headerTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  headerRight: { width: 34 },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: Spacing.md,
    marginTop: Spacing.lg,
    marginLeft: Spacing.xs,
  },
  adjustCard: { padding: Spacing.lg, borderRadius: BorderRadius.lg, borderWidth: 1, marginBottom: Spacing.md },
  adjustRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.sm },
  adjustName: { flex: 1, fontSize: 16, fontWeight: '600' },
  adjustTime: { fontSize: 15 },
  adjustButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  adjustMinutes: { width: 36, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  settingIconContainer: {
    width: 42,
    height: 42,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  settingTextContainer: { flex: 1 },
  settingLabel: { fontSize: 16, fontWeight: '600' },
  settingSubtitle: { fontSize: 13, marginTop: 2 },
  themeChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  themeChipLabel: { fontSize: 15, fontWeight: '500' },
});
