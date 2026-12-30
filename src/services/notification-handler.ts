import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Href, router } from 'expo-router';
import { isAdhanPlaying, playAdhan, stopAdhan } from '@/services/adhan-player';
import { quranPlayer } from '@/services/quran-player';
import { updateJournal } from '@/services/journal';
import { getTranslate } from '@/services/language';
import type { PrayerKey } from '@/constants/prayers';
import { isExpoGo } from '@/utils/runtime';

export const ADHAN_CATEGORY_ID = 'adhan-alarm';
export const STOP_ADHAN_ACTION = 'STOP_ADHAN';
export const CHANNEL_DEFAULT = 'adhan_alarm_default';
export const CHANNEL_FAJR = 'adhan_alarm_fajr';
export const CHANNEL_SILENT = 'prayer_time_silent';
export const CHANNEL_JUMUAH = 'jumuah_reminder';
export const JUMUAH_CATEGORY_ID = 'jumuah-reminder';
export const CHANNEL_PRAYED = 'prayed_reminder';
export const PRAYED_CATEGORY_ID = 'prayed-reminder';
const PRAYED_ACTION = 'PRAYED';
const NOT_YET_ACTION = 'NOT_YET';
const JUMUAH_LATER_ACTION = 'JUMUAH_LATER';
const NOTIFICATION_ACTION_TASK = 'notification-action';
/** Opening the app from an adhan notification carries on with the adhan only while it is fresh. */
const ADHAN_FRESH_MS = 3 * 60_000;

let handlersRegistered = false;
let appReady = false;
let openWhenReady: Href | null = null;
let lastHandled = '';

// Stop pressed while the app is closed: removing the notification ends its sound.
TaskManager.defineTask<Notifications.NotificationTaskPayload>(
  NOTIFICATION_ACTION_TASK,
  async ({ data }) => {
    if (data && 'actionIdentifier' in data) {
      await dismissIfActionOnly(data);
    }
  }
);

export function logPrayed(day: string, prayer: PrayerKey, prayed: boolean) {
  updateJournal((j) => {
    const others = (j.prayed[day] ?? []).filter((p) => p !== prayer);
    return { prayed: { ...j.prayed, [day]: prayed ? [...others, prayer] : others } };
  });
}

/** `prayed-asr-2026-12-24`; read back when its button is pressed. */
export const prayedReminderId = (prayer: PrayerKey, day: string) => `prayed-${prayer}-${day}`;

async function dismissIfActionOnly(response: Notifications.NotificationResponse) {
  const { identifier } = response.notification.request;
  if (response.actionIdentifier === PRAYED_ACTION) {
    // From the id, because Android leaves `data` out when the app is closed.
    const [, prayer, ...day] = identifier.split('-');
    logPrayed(day.join('-'), prayer as PrayerKey, true);
  }
  if ([STOP_ADHAN_ACTION, JUMUAH_LATER_ACTION, PRAYED_ACTION, NOT_YET_ACTION].includes(response.actionIdentifier)) {
    await Notifications.dismissNotificationAsync(identifier);
  }
}

function open(route: Href) {
  if (appReady) router.push(route);
  else openWhenReady = route;
}

/** Home calls this once it is on screen, so a tapped reminder opens on top of it. */
export function markAppReady() {
  appReady = true;
  if (openWhenReady) {
    router.push(openWhenReady);
    openWhenReady = null;
  }
}

export async function setupAdhanNotificationInfrastructure() {
  if (isExpoGo) return;
  const t = getTranslate();

  await Notifications.setNotificationCategoryAsync(ADHAN_CATEGORY_ID, [
    {
      identifier: STOP_ADHAN_ACTION,
      buttonTitle: t('Stop', 'روکیں'),
      options: {
        isDestructive: true,
        opensAppToForeground: false,
      },
    },
  ]);

  await Notifications.setNotificationCategoryAsync(JUMUAH_CATEGORY_ID, [
    { identifier: 'JUMUAH_PLAY', buttonTitle: t('Play Surah Al-Kahf', 'سورۃ الکہف چلائیں') },
    {
      identifier: JUMUAH_LATER_ACTION,
      buttonTitle: t('Not now', 'ابھی نہیں'),
      options: { opensAppToForeground: false },
    },
  ]);

  await Notifications.setNotificationCategoryAsync(PRAYED_CATEGORY_ID, [
    { identifier: PRAYED_ACTION, buttonTitle: t('Yes, prayed', 'جی، پڑھ لی'), options: { opensAppToForeground: false } },
    { identifier: NOT_YET_ACTION, buttonTitle: t('Not yet', 'ابھی نہیں'), options: { opensAppToForeground: false } },
  ]);

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_PRAYED, {
      name: t('Prayer reminder', 'نماز کی یاد دہانی'),
      importance: Notifications.AndroidImportance.HIGH,
    });
    await Notifications.setNotificationChannelAsync(CHANNEL_JUMUAH, {
      name: t("Jumu'ah reminder", 'جمعہ کی یاد دہانی'),
      importance: Notifications.AndroidImportance.HIGH,
    });
    await Notifications.setNotificationChannelAsync(CHANNEL_DEFAULT, {
      name: t('Adhan Alarm', 'اذان'),
      importance: Notifications.AndroidImportance.MAX,
      sound: 'azan_default',
      audioAttributes: {
        usage: Notifications.AndroidAudioUsage.ALARM,
        contentType: Notifications.AndroidAudioContentType.SONIFICATION,
      },
      vibrationPattern: [0, 500, 250, 500],
      bypassDnd: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });

    // Used while the adhan is switched off: a normal notification without sound.
    await Notifications.setNotificationChannelAsync(CHANNEL_SILENT, {
      name: t('Prayer time (no adhan)', 'نماز کا وقت (بغیر اذان)'),
      importance: Notifications.AndroidImportance.HIGH,
      sound: null,
      vibrationPattern: [0, 250],
    });

    await Notifications.setNotificationChannelAsync(CHANNEL_FAJR, {
      name: t('Fajr Adhan Alarm', 'فجر کی اذان'),
      importance: Notifications.AndroidImportance.MAX,
      sound: 'azan_fajr',
      audioAttributes: {
        usage: Notifications.AndroidAudioUsage.ALARM,
        contentType: Notifications.AndroidAudioContentType.SONIFICATION,
      },
      vibrationPattern: [0, 500, 250, 500],
      bypassDnd: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }
}

function isAdhanPayload(data: Record<string, unknown> | undefined): boolean {
  return data?.type === 'adhan';
}

export function registerAdhanNotificationHandlers() {
  if (isExpoGo || handlersRegistered) return;
  handlersRegistered = true;

  void Notifications.registerTaskAsync(NOTIFICATION_ACTION_TASK);

  Notifications.addNotificationReceivedListener((notification) => {
    const data = notification.request.content.data as Record<string, unknown>;
    if (!isAdhanPayload(data)) return;
    quranPlayer.pause();
    void playAdhan(String(data.sound ?? data.prayer ?? ''), Number(data.volume ?? 80));
  });

  Notifications.addNotificationResponseReceivedListener(handleResponse);
  const launchedBy = Notifications.getLastNotificationResponse();
  if (launchedBy) handleResponse(launchedBy);
}

function handleResponse(response: Notifications.NotificationResponse) {
  const { request, date } = response.notification;
  const id = `${request.identifier}|${date}|${response.actionIdentifier}`;
  if (id === lastHandled) return;
  lastHandled = id;
  Notifications.clearLastNotificationResponse();

  void dismissIfActionOnly(response);
  const data = request.content.data as Record<string, unknown>;

  if (response.actionIdentifier === STOP_ADHAN_ACTION) {
    void stopAdhan();
  } else if (data?.type === 'jumuah' && response.actionIdentifier !== JUMUAH_LATER_ACTION) {
    open('/(main)/read?surah=18&autoplay=1');
  } else if (data?.type === 'prayed' && response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
    open('/(main)/tracker');
  } else if (data?.type === 'dua' && typeof data.duaId === 'string') {
    open({ pathname: '/(main)/duas/[id]', params: { id: data.duaId } });
  } else if (isAdhanPayload(data) && Date.now() - date < ADHAN_FRESH_MS && !isAdhanPlaying()) {
    void playAdhan(String(data.sound ?? data.prayer ?? ''), Number(data.volume ?? 80));
  }
}
