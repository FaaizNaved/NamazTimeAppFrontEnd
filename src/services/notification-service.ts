import { Platform } from 'react-native';
import * as Device from 'expo-device';
import { isExpoGo } from '@/utils/runtime';
import { prayerTimeApi, TodayPrayerTimes } from '@/api/prayer-time-api';
import {
  storageService,
  PrayerNotificationPrefs,
  SavedLocation,
} from '@/services/storage-service';
import {
  ADHAN_CATEGORY_ID,
  CHANNEL_DEFAULT,
  CHANNEL_FAJR,
  CHANNEL_SILENT,
  dismissPlayingNotification,
  setupAdhanNotificationInfrastructure,
} from '@/services/notification-handler';
import { PRAYER_NAMES, PrayerKey, prayerLabel } from '@/constants/prayers';
import { getTranslate } from '@/services/language';
import { stopAdhan } from '@/services/adhan-player';
import { loadPrayerTimes, savePrayerTimes } from '@/services/prayer-times-cache';
import { SCHEDULE_AHEAD_DAYS } from '@/constants/scheduling';
import {
  markScheduleRefreshed,
  shouldSkipScheduleRefresh,
} from '@/services/schedule-refresh-cache';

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
      handleNotification: async (notification) => ({
        shouldShowAlert: true,
        // The adhan is played by the app itself; dua reminders use the normal sound.
        shouldPlaySound: notification.request.content.data?.type === 'dua',
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    handlerConfigured = true;
  }

  return notificationsModule;
}

const PRAYER_SCHEDULE: {
  key: PrayerKey;
  timeField: keyof TodayPrayerTimes;
  sound: string;
  channelId: string;
}[] = [
  { key: 'fajr', timeField: 'fajr', sound: 'azan_fajr', channelId: CHANNEL_FAJR },
  { key: 'dhuhr', timeField: 'dhuhr', sound: 'azan_default', channelId: CHANNEL_DEFAULT },
  { key: 'asr', timeField: 'asr', sound: 'azan_default', channelId: CHANNEL_DEFAULT },
  { key: 'maghrib', timeField: 'maghrib', sound: 'azan_default', channelId: CHANNEL_DEFAULT },
  { key: 'isha', timeField: 'isha', sound: 'azan_default', channelId: CHANNEL_DEFAULT },
];

function parseTimeOnDate(timeStr: string, baseDate: Date): Date | null {
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  const result = new Date(baseDate);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

export const notificationService = {
  initialize: async () => {
    if (isExpoGo) return;
    await loadNotifications();
    await setupAdhanNotificationInfrastructure();
  },

  requestPermissions: async (): Promise<boolean> => {
    const Notifications = await loadNotifications();
    if (!Notifications || !Device.isDevice) return false;

    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: true },
    });
    return status === 'granted';
  },

  /** Cancels every adhan alarm, keeping the user's dua reminders. */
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

  schedulePrayerNotifications: async (
    times: TodayPrayerTimes,
    prefs: PrayerNotificationPrefs,
    adhanEnabled: boolean,
    prayerDate?: string
  ) => {
    const Notifications = await loadNotifications();
    if (!Notifications) return;

    await setupAdhanNotificationInfrastructure();

    const t = getTranslate();
    const baseDate = prayerDate ? new Date(prayerDate) : new Date();
    if (Number.isNaN(baseDate.getTime())) {
      baseDate.setTime(Date.now());
    }

    for (const prayer of PRAYER_SCHEDULE) {
      const pref = prefs[prayer.key];
      if (!pref.enabled) continue;

      const timeValue = times[prayer.timeField];
      if (!timeValue || typeof timeValue !== 'string') continue;

      const triggerDate = parseTimeOnDate(timeValue, baseDate);
      if (!triggerDate) continue;

      // This runs every time Home opens, so a prayer that has already passed must
      // be skipped; otherwise its adhan would play again on each visit.
      if (triggerDate.getTime() <= Date.now()) continue;

      const name = prayerLabel(prayer.key, t);
      const { en, ur } = PRAYER_NAMES[prayer.key];
      const channelId = adhanEnabled ? prayer.channelId : CHANNEL_SILENT;
      const dateKey = triggerDate.toISOString().slice(0, 10);

      await Notifications.scheduleNotificationAsync({
        identifier: `adhan-${prayer.key}-${dateKey}`,
        content: {
          title: adhanEnabled
            ? `${t('Adhan', 'اذان')} — ${name}`
            : t(`${en} time`, `${ur} کا وقت`),
          body: t(`It is time for ${en} prayer.`, `${ur} کی نماز کا وقت ہو گیا۔`),
          // The "Stop" button only makes sense when the adhan plays.
          ...(adhanEnabled ? { categoryIdentifier: ADHAN_CATEGORY_ID } : {}),
          priority: Notifications.AndroidNotificationPriority.MAX,
          data: {
            // Only the 'adhan' type makes the app play the adhan.
            type: adhanEnabled ? 'adhan' : 'prayer',
            prayer: prayer.key,
            prayerName: name,
            sound: prayer.sound,
            volume: pref.volume,
          },
          ...(Platform.OS === 'android'
            ? { channelId, ongoing: adhanEnabled }
            : adhanEnabled
              ? { sound: `${prayer.sound}.mp3` }
              : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          channelId: Platform.OS === 'android' ? channelId : undefined,
        },
      });
    }
  },

  /** Download prayer times once, schedule local alarms for SCHEDULE_AHEAD_DAYS (no server push). */
  refreshPrayerSchedule: async (location: SavedLocation) => {
    return scheduleLocalAlarmsForLocation(location);
  },
};

let rebuildQueue: Promise<unknown> = Promise.resolve();

/**
 * Replaces all prayer alarms with the given days. Runs one at a time, reading the
 * settings inside, so a slow refresh can never bring back an outdated setting.
 */
function rebuildAlarms(days: TodayPrayerTimes[]): Promise<void> {
  const run = rebuildQueue.then(async () => {
    const [prefs, adhanEnabled] = await Promise.all([
      storageService.getNotificationPrefs(),
      storageService.getAdhanEnabled(),
    ]);
    await notificationService.cancelAdhanAlarms();

    const seen = new Set<string>();
    for (const day of days) {
      const dateKey = normalizeDateKey(day.prayerDate);
      if (!dateKey || seen.has(dateKey)) continue;
      seen.add(dateKey);
      await notificationService.schedulePrayerNotifications(
        day,
        prefs,
        adhanEnabled,
        day.prayerDate
      );
    }
  });
  rebuildQueue = run.catch(() => {});
  return run;
}

/** Main adhan switch. Works offline, using the prayer times already downloaded. */
export async function setAdhanEnabled(enabled: boolean): Promise<void> {
  await storageService.saveAdhanEnabled(enabled);
  if (isExpoGo) return;
  if (!enabled) {
    await stopAdhan();
    await dismissPlayingNotification();
  }

  const days = loadPrayerTimes();
  if (days.length > 0) {
    await rebuildAlarms(days);
    return;
  }
  // Nothing downloaded yet: remove alarms that may have the old setting, then download.
  await notificationService.cancelAdhanAlarms();
  await performLocalAlarmScheduling({ force: true });
}

/** Rewrites the waiting alarms in the language the user has just chosen. Works offline. */
export async function refreshAlarmTexts(): Promise<void> {
  if (isExpoGo) return;
  const days = loadPrayerTimes();
  if (days.length > 0) await rebuildAlarms(days);
}

/** Used by Home screen, app launch, and background task. */
export async function scheduleLocalAlarmsForLocation(
  location: SavedLocation
): Promise<TodayPrayerTimes | null> {
  const code = location.locationCode;
  if (!code) return null;

  let times = await prayerTimeApi.getTodayPrayerTimes(code);
  if (!times) {
    try {
      await prayerTimeApi.generatePrayerTimes(code);
      times = await prayerTimeApi.getTodayPrayerTimes(code);
    } catch {
      return null;
    }
  }

  if (!times) return null;

  if (!isExpoGo) {
    const granted = await notificationService.requestPermissions();
    if (granted) {
      const upcoming = await prayerTimeApi.getUpcomingPrayerTimes(code, SCHEDULE_AHEAD_DAYS);
      const daysToSchedule = upcoming.length > 0 ? upcoming : [times];
      savePrayerTimes(daysToSchedule);
      await rebuildAlarms(daysToSchedule);
    }
  }

  return times;
}

function normalizeDateKey(value: string | undefined): string {
  if (!value) return '';
  return value.slice(0, 10);
}

export interface ScheduleRefreshOptions {
  /** Bypass the 6-hour throttle (e.g. app launch, preference change). */
  force?: boolean;
}

/** Entry point for launch + background fetch. */
export async function performLocalAlarmScheduling(
  options: ScheduleRefreshOptions = {}
): Promise<TodayPrayerTimes | null> {
  if (await shouldSkipScheduleRefresh(options.force ?? false)) {
    const loc = await storageService.getLocation();
    if (!loc?.locationCode) return null;
    try {
      return await prayerTimeApi.getTodayPrayerTimes(loc.locationCode);
    } catch {
      return null;
    }
  }

  const location = await storageService.getLocation();
  if (!location?.locationCode) return null;

  const times = await scheduleLocalAlarmsForLocation(location);
  if (times) {
    await markScheduleRefreshed();
  }
  return times;
}
