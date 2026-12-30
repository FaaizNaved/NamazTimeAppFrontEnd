import { Platform } from 'react-native';
import { isExpoGo } from '@/utils/runtime';
import {
  AppSettings,
  storageService,
  PrayerNotificationPrefs,
  SavedLocation,
} from '@/services/storage-service';
import {
  ADHAN_CATEGORY_ID,
  CHANNEL_DEFAULT,
  CHANNEL_FAJR,
  CHANNEL_JUMUAH,
  CHANNEL_PRAYED,
  CHANNEL_SILENT,
  JUMUAH_CATEGORY_ID,
  logPrayed,
  PRAYED_CATEGORY_ID,
  prayedReminderId,
  setupAdhanNotificationInfrastructure,
} from '@/services/notification-handler';
import { PRAYER_NAMES, PrayerKey, prayerLabel } from '@/constants/prayers';
import { stopAdhan } from '@/services/adhan-player';
import { hasPrayed } from '@/services/journal';
import { getLanguage, getTranslate } from '@/services/language';
import { DayTimes, formatTime, getJumuahTime, getPrayerTimes } from '@/services/prayer-times';
import {
  CLEAR_NOTIFICATIONS_AFTER_HOURS,
  ISHA_REMINDER_MINUTES,
  JUMUAH_REMINDER_MINUTES,
  PRAYED_REMINDER_DAYS,
  PRAYED_REMINDER_MINUTES,
  SCHEDULE_AHEAD_DAYS,
} from '@/constants/scheduling';

type NotificationsModule = typeof import('expo-notifications');

let notificationsModule: NotificationsModule | null = null;
let handlerConfigured = false;

/** Dua reminders use this prefix so that refreshing adhan alarms leaves them alone. */
export const DUA_NOTIFICATION_PREFIX = 'dua-';

async function loadNotifications(): Promise<NotificationsModule | null> {
  if (isExpoGo) return null;

  if (!notificationsModule) {
    notificationsModule = await import('expo-notifications');
  }

  if (!handlerConfigured) {
    notificationsModule.setNotificationHandler({
      // The adhan is played by the app itself while it is open, at the chosen volume; with the adhan off, prayers are silent.
      handleNotification: async (notification) => ({
        shouldPlaySound: !['adhan', 'prayer'].includes(String(notification.request.content.data?.type)),
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    handlerConfigured = true;
  }

  return notificationsModule;
}

const PRAYER_SCHEDULE: { key: PrayerKey; sound: string; channelId: string }[] = [
  { key: 'fajr', sound: 'azan_fajr', channelId: CHANNEL_FAJR },
  { key: 'dhuhr', sound: 'azan_default', channelId: CHANNEL_DEFAULT },
  { key: 'asr', sound: 'azan_default', channelId: CHANNEL_DEFAULT },
  { key: 'maghrib', sound: 'azan_default', channelId: CHANNEL_DEFAULT },
  { key: 'isha', sound: 'azan_default', channelId: CHANNEL_DEFAULT },
];

async function scheduleAdhan(
  Notifications: NotificationsModule,
  prayer: (typeof PRAYER_SCHEDULE)[number],
  at: Date,
  volume: number,
  identifier: string,
  adhanEnabled: boolean
) {
  const t = getTranslate();
  const name = prayerLabel(prayer.key, t);
  const { en, ur } = PRAYER_NAMES[prayer.key];
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: adhanEnabled ? `${t('Adhan', 'اذان')} — ${name}` : t(`${en} time`, `${ur} کا وقت`),
      body: t(`It is time for ${en} prayer.`, `${ur} کی نماز کا وقت ہو گیا۔`),
      // The "Stop" button only makes sense when the adhan plays.
      ...(adhanEnabled && { categoryIdentifier: ADHAN_CATEGORY_ID }),
      priority: Notifications.AndroidNotificationPriority.MAX,
      data: {
        // Only the 'adhan' type makes the app play the adhan.
        type: adhanEnabled ? 'adhan' : 'prayer',
        prayer: prayer.key,
        prayerName: name,
        sound: prayer.sound,
        volume,
      },
      ...(Platform.OS !== 'android' && adhanEnabled && { sound: `${prayer.sound}.mp3` }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: Platform.OS === 'android' ? (adhanEnabled ? prayer.channelId : CHANNEL_SILENT) : undefined,
    },
  });
}

const ENDS_AT = { fajr: 'sunrise', dhuhr: 'asr', asr: 'maghrib', maghrib: 'isha' } as const;

async function schedulePrayedReminder(
  Notifications: NotificationsModule,
  day: DayTimes,
  { key }: (typeof PRAYER_SCHEDULE)[number],
  tz: string
) {
  const end = key === 'isha' ? null : day[ENDS_AT[key]];
  const at = end
    ? new Date(end.getTime() - PRAYED_REMINDER_MINUTES * 60_000)
    : new Date(day.isha.getTime() + ISHA_REMINDER_MINUTES * 60_000);
  if (at.getTime() <= Date.now() || hasPrayed(day.dateKey, key)) return;
  const t = getTranslate();
  const { en, ur } = PRAYER_NAMES[key];
  await Notifications.scheduleNotificationAsync({
    identifier: prayedReminderId(key, day.dateKey),
    content: {
      title: t(`Have you prayed ${en}?`, `کیا آپ نے ${ur} پڑھ لی؟`),
      body: end
        ? t(`Its time ends at ${formatTime(end, tz)}.`, `اس کا وقت ${formatTime(end, tz)} پر ختم ہوگا۔`)
        : t('Pray it before you sleep.', 'سونے سے پہلے پڑھ لیں۔'),
      categoryIdentifier: PRAYED_CATEGORY_ID,
      data: { type: 'prayed' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: Platform.OS === 'android' ? CHANNEL_PRAYED : undefined,
    },
  });
}

async function scheduleDays(
  Notifications: NotificationsModule,
  days: DayTimes[],
  location: SavedLocation,
  prefs: PrayerNotificationPrefs,
  settings: AppSettings,
  adhanEnabled: boolean
) {
  const t = getTranslate();
  const now = Date.now();
  for (const [i, day] of days.entries()) {
    for (const prayer of PRAYER_SCHEDULE) {
      const { enabled, volume } = prefs[prayer.key];
      const at = day[prayer.key];
      if (!enabled) continue;
      if (settings.prayedReminder && i < PRAYED_REMINDER_DAYS) {
        await schedulePrayedReminder(Notifications, day, prayer, location.tz);
      }
      if (at.getTime() <= now) continue;
      await scheduleAdhan(Notifications, prayer, at, volume, `adhan-${prayer.key}-${day.dateKey}`, adhanEnabled);
    }

    if (!day.isFriday || !settings.jumuahReminder) continue;
    const remindAt = new Date(
      getJumuahTime(day, settings, location.tz).getTime() - JUMUAH_REMINDER_MINUTES * 60_000
    );
    if (remindAt.getTime() <= now) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `jumuah-${day.dateKey}`,
      content: {
        title: t(`Jumu'ah is in ${JUMUAH_REMINDER_MINUTES} minutes`, `جمعہ میں ${JUMUAH_REMINDER_MINUTES} منٹ باقی ہیں`),
        body: t(
          'It is Sunnah to recite Surah Al-Kahf on Friday. Shall we play it?',
          'جمعہ کے دن سورۃ الکہف پڑھنا سنت ہے۔ کیا اسے چلائیں؟'
        ),
        categoryIdentifier: JUMUAH_CATEGORY_ID,
        data: { type: 'jumuah' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: remindAt,
        channelId: Platform.OS === 'android' ? CHANNEL_JUMUAH : undefined,
      },
    });
  }
}

export const notificationService = {
  initialize: async () => {
    if (isExpoGo) return;
    await loadNotifications();
    await setupAdhanNotificationInfrastructure();
  },

  requestPermissions: async (): Promise<boolean> => {
    const Notifications = await loadNotifications();
    if (!Notifications) return false;

    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: true },
    });
    return status === 'granted';
  },

  /** Cancels every alarm made here, keeping the user's dua reminders. */
  cancelAdhanAlarms: async () => {
    const Notifications = await loadNotifications();
    if (!Notifications) return;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((item) => !item.identifier.startsWith(DUA_NOTIFICATION_PREFIX))
        .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier))
    );
  },

  /** Real alarm through the same path as every prayer, so the user can check their phone lets it ring. */
  scheduleTestAdhan: async (seconds: number): Promise<boolean> => {
    const Notifications = await loadNotifications();
    if (!Notifications || !(await notificationService.requestPermissions())) return false;
    const at = new Date(Date.now() + seconds * 1000);
    await scheduleAdhan(Notifications, PRAYER_SCHEDULE[1], at, 100, 'adhan-test', true);
    return true;
  },
};

/** Marks a prayer in the tracker and drops its reminder, or brings the reminder back. */
export async function setPrayed(day: string, prayer: PrayerKey, prayed: boolean): Promise<void> {
  logPrayed(day, prayer, prayed);
  if (!prayed) {
    scheduledFor = '';
    await performLocalAlarmScheduling();
    return;
  }
  const Notifications = await loadNotifications();
  const id = prayedReminderId(prayer, day);
  await Notifications?.cancelScheduledNotificationAsync(id);
  await Notifications?.dismissNotificationAsync(id);
}

/** Main adhan switch: off leaves a silent notification at each prayer time. */
export async function setAdhanEnabled(enabled: boolean): Promise<void> {
  await storageService.saveAdhanEnabled(enabled);
  if (!enabled) await stopAdhan();
  await performLocalAlarmScheduling();
}

async function clearOldNotifications() {
  const Notifications = await loadNotifications();
  const before = Date.now() - CLEAR_NOTIFICATIONS_AFTER_HOURS * 3_600_000;
  for (const { date, request } of (await Notifications?.getPresentedNotificationsAsync()) ?? []) {
    if (date < before && !request.identifier.startsWith(DUA_NOTIFICATION_PREFIX)) await Notifications?.dismissNotificationAsync(request.identifier);
  }
}

let scheduledFor = '';
let queue: Promise<unknown> = Promise.resolve();

/**
 * Schedules the next SCHEDULE_AHEAD_DAYS of alarms. Used by launch, home, settings and the background task.
 * Calls run one after another, and one that would change nothing since the last is skipped.
 */
export function performLocalAlarmScheduling(): Promise<void> {
  const run = queue.then(async () => {
    await clearOldNotifications().catch(() => {}); // must never stop the azaans from being scheduled
    const [location, prefs, settings, adhanEnabled] = await Promise.all([
      storageService.getLocation(),
      storageService.getNotificationPrefs(),
      storageService.getSettings(),
      storageService.getAdhanEnabled(),
    ]);
    if (!location) return;

    const days = getPrayerTimes(location, settings, SCHEDULE_AHEAD_DAYS);
    const key = JSON.stringify([location, prefs, settings, adhanEnabled, getLanguage(), days[0].dateKey]);
    if (key === scheduledFor) return;

    const Notifications = await loadNotifications();
    if (!Notifications || !(await notificationService.requestPermissions())) return;

    scheduledFor = '';
    await setupAdhanNotificationInfrastructure();
    await notificationService.cancelAdhanAlarms();
    await scheduleDays(Notifications, days, location, prefs, settings, adhanEnabled);
    scheduledFor = key;
  });
  queue = run.catch(() => {});
  return run;
}
