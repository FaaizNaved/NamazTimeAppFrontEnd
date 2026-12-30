import React, { useCallback, useState } from 'react';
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
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { useAppTheme } from '@/contexts/theme-context';
import { useLanguage, useTranslate } from '@/contexts/language-context';
import { Language } from '@/services/language';
import { ScreenHeader } from '@/components/common/screen-header';
import { PRAYER_KEYS, PrayerKey, prayerLabel } from '@/constants/prayers';
import {
  AppSettings,
  SavedLocation,
  storageService,
  ThemeMode,
} from '@/services/storage-service';
import { notificationService, performLocalAlarmScheduling } from '@/services/notification-service';
import { defaultMadhab, formatTime, getPrayerTimes } from '@/services/prayer-times';
import { DropdownPicker } from '@/components/common/dropdown-picker';
import { appVersion } from '@/utils/runtime';

const TEST_SECONDS = 15;
/** 12:00 to 3:00 PM, every 5 minutes. */
const JUMUAH_TIMES = Array.from({ length: 37 }, (_, i) => {
  const minutes = 12 * 60 + i * 5;
  const h = Math.floor(minutes / 60);
  const m = String(minutes % 60).padStart(2, '0');
  return { value: `${h}:${m}`, label: `${h > 12 ? h - 12 : h}:${m} PM` };
});

// Always in both languages, so anyone can find their own.
const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'ur', label: 'صرف اردو · Urdu only' },
  { value: 'en', label: 'English only · صرف انگریزی' },
  { value: 'both', label: 'Urdu and English · اردو اور انگریزی' },
];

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
  const router = useRouter();
  const colorScheme = useAppColorScheme();
  const theme = Colors[colorScheme];
  const t = useTranslate();
  const { language, setLanguage } = useLanguage();
  const { themeMode, setThemeMode } = useAppTheme();

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [location, setLocation] = useState<SavedLocation | null>(null);

  useFocusEffect(
    useCallback(() => {
      void storageService.getSettings().then(setSettings);
      void storageService.getLocation().then(setLocation);
      void performLocalAlarmScheduling(); // the city may have just been changed
    }, [])
  );

  const ASR = {
    hanafi: t('Hanafi (later)', 'حنفی (بعد میں)'),
    shafi: t('Shafi, Maliki, Hanbali (earlier)', 'شافعی، مالکی، حنبلی (پہلے)'),
  };
  const DHUHR_TIME = t('Same as Dhuhr time', 'ظہر کے وقت پر');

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
      ok ? t('Now lock your phone', 'اب فون لاک کریں') : t('Notifications are off', 'اطلاعات بند ہیں'),
      ok
        ? [
            t(
              `The adhan will ring in ${TEST_SECONDS} seconds.`,
              `اذان ${TEST_SECONDS} سیکنڈ میں بجے گی۔`
            ),
            // The test always rings, so say when real prayer times will not.
            ...((await storageService.getAdhanEnabled())
              ? []
              : [
                  t(
                    'At prayer times it stays silent until you turn on "Play adhan" on Home.',
                    'نماز کے وقت اذان تب بجے گی جب آپ ہوم پر "اذان چلائیں" آن کریں گے۔'
                  ),
                ]),
          ].join('\n\n')
        : t(
            'Allow notifications for this app in your phone settings.',
            'فون کی سیٹنگز میں اس ایپ کی اطلاعات کی اجازت دیں۔'
          )
    );
  };

  const handleNotRinging = () => {
    Alert.alert(
      t('Adhan not ringing?', 'اذان نہیں بج رہی؟'),
      t(
        'First check that "Play adhan" is on in Home. Some phones (Xiaomi, Oppo, Vivo, Realme, Samsung) stop alarms to save battery. In the app settings, set Battery to "Unrestricted", allow Autostart, and turn notifications on. Also check that the alarm volume is up.',
        'پہلے دیکھیں کہ ہوم پر "اذان چلائیں" آن ہے۔ کچھ فون (Xiaomi، Oppo، Vivo، Realme، Samsung) بیٹری بچانے کے لیے الارم روک دیتے ہیں۔ ایپ کی سیٹنگز میں بیٹری کو "Unrestricted" کریں، Autostart کی اجازت دیں اور اطلاعات آن کریں۔ الارم کی آواز بھی چیک کریں۔'
      ),
      [{ text: t('Close', 'بند کریں') }, { text: t('Open app settings', 'ایپ کی سیٹنگز کھولیں'), onPress: () => Linking.openSettings() }]
    );
  };

  const handleThemeChange = async (mode: ThemeMode) => {
    await setThemeMode(mode);
  };

  const isDarkOn = themeMode === 'dark';

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title={t('Settings', 'ترتیبات')} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          {t('LANGUAGE', 'زبان')}
        </Text>
        {LANGUAGES.map(({ value, label }) => (
          <TouchableOpacity
            key={value}
            style={[
              styles.themeChipRow,
              {
                backgroundColor: theme.card,
                borderColor: language === value ? theme.primary : theme.borderLight,
              },
            ]}
            onPress={() => void setLanguage(value)}
            activeOpacity={0.7}
            accessibilityRole="radio"
            accessibilityState={{ checked: language === value }}
          >
            <Text style={[styles.themeChipLabel, { color: theme.text }]}>{label}</Text>
            <Ionicons
              name={language === value ? 'checkmark-circle' : 'ellipse-outline'}
              size={22}
              color={language === value ? theme.primary : theme.textMuted}
            />
          </TouchableOpacity>
        ))}

        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          {t('APPEARANCE', 'ظاہری شکل')}
        </Text>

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
            <Text style={[styles.settingLabel, { color: theme.text }]}>
              {t('Dark Mode (AMOLED)', 'ڈارک موڈ')}
            </Text>
            <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
              {t('Pure black background for OLED screens.', 'اسکرین کا پس منظر مکمل سیاہ۔')}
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
            {t('Use system theme', 'فون کی تھیم استعمال کریں')}
          </Text>
          {themeMode === 'system' && (
            <Ionicons name="checkmark-circle" size={22} color={theme.primary} />
          )}
        </TouchableOpacity>

        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          {t('LOCATION', 'مقام')}
        </Text>

        <SettingItem
          icon="location"
          label={t('Change Location', 'مقام تبدیل کریں')}
          subtitle={
            location
              ? `${location.city}${location.auto ? ` (${t('follows your GPS', 'جی پی ایس کے مطابق')})` : ''}`
              : t('Update your city for accurate prayer times.', 'نماز کے درست اوقات کے لیے اپنا شہر بدلیں۔')
          }
          onPress={() => router.push('/location-setup')}
        />

        {settings && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              {t('ADHAN', 'اذان')}
            </Text>
            <DropdownPicker
              label={t('Asr time', 'عصر کا وقت')}
              placeholder=""
              items={Object.values(ASR)}
              selectedValue={ASR[settings.asrMadhab ?? defaultMadhab(location?.countryCode)]}
              onSelect={(v) => change({ asrMadhab: v === ASR.hanafi ? 'hanafi' : 'shafi' })}
            />
            <View style={[styles.adjustCard, { backgroundColor: theme.card, borderColor: theme.borderLight }]}>
              <Text style={[styles.settingLabel, { color: theme.text }]}>
                {t('Match your masjid', 'اپنی مسجد سے ملائیں')}
              </Text>
              <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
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
                    <View key={key} style={styles.adjustRow}>
                      <Text style={[styles.adjustName, { color: theme.text }]}>{name}</Text>
                      <Text style={[styles.adjustTime, { color: theme.textSecondary }]}>
                        {formatTime(today[key], location.tz)}
                      </Text>
                      <TouchableOpacity
                        style={[styles.adjustButton, { borderColor: theme.primary }]}
                        onPress={() => nudge(key, -1)}
                        accessibilityRole="button"
                        accessibilityLabel={`${name}: ${t('one minute earlier', 'ایک منٹ پہلے')}`}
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
                        accessibilityLabel={`${name}: ${t('one minute later', 'ایک منٹ بعد')}`}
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
                <Text style={[styles.settingLabel, { color: theme.text }]}>
                  {t('Have you prayed?', 'کیا آپ نے نماز پڑھ لی؟')}
                </Text>
                <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
                  {t(
                    'Reminds you before a prayer time ends, unless you marked it as prayed.',
                    'نماز کا وقت ختم ہونے سے پہلے یاد دلاتا ہے، اگر آپ نے پڑھنے کا نشان نہ لگایا ہو۔'
                  )}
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
              label={t('Test the adhan', 'اذان آزمائیں')}
              subtitle={t(
                `Rings in ${TEST_SECONDS} seconds, even with the phone locked.`,
                `${TEST_SECONDS} سیکنڈ میں بجے گی، فون لاک ہو تب بھی۔`
              )}
              onPress={handleTestAdhan}
            />
            <SettingItem
              icon="help-circle"
              label={t('Adhan not ringing?', 'اذان نہیں بج رہی؟')}
              subtitle={t('Fix battery and autostart settings.', 'بیٹری اور آٹو اسٹارٹ کی سیٹنگ ٹھیک کریں۔')}
              onPress={handleNotRinging}
            />

            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              {t("JUMU'AH", 'جمعہ')}
            </Text>
            <View
              style={[styles.themeChipRow, { backgroundColor: theme.card, borderColor: theme.borderLight }]}
            >
              <View style={styles.settingTextContainer}>
                <Text style={[styles.settingLabel, { color: theme.text }]}>
                  {t('Surah Al-Kahf reminder', 'سورۃ الکہف کی یاد دہانی')}
                </Text>
                <Text style={[styles.settingSubtitle, { color: theme.textSecondary }]}>
                  {t("Every Friday, 20 minutes before Jumu'ah.", 'ہر جمعہ، نمازِ جمعہ سے 20 منٹ پہلے۔')}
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

        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          {t('ABOUT', 'معلومات')}
        </Text>

        <SettingItem
          icon="people"
          label={t('About Us', 'ہمارے بارے میں')}
          onPress={() => router.push('/(main)/about')}
        />

        <SettingItem
          icon="information-circle"
          label={t('App Version', 'ایپ کا ورژن')}
          subtitle={appVersion}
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
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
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
