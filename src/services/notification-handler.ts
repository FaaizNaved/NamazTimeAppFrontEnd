import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { playAdhan, stopAdhan } from '@/services/adhan-player';
import { getTranslate } from '@/services/language';
import { isExpoGo } from '@/utils/runtime';

export const ADHAN_CATEGORY_ID = 'adhan-alarm';
export const STOP_ADHAN_ACTION = 'STOP_ADHAN';
export const CHANNEL_DEFAULT = 'adhan_alarm_default';
export const CHANNEL_FAJR = 'adhan_alarm_fajr';
export const CHANNEL_SILENT = 'prayer_time_silent';
const PLAYING_NOTIFICATION_ID = 'adhan-playing';

let handlersRegistered = false;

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

  if (Platform.OS === 'android') {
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

async function showPlayingNotification(prayerName: string) {
  const t = getTranslate();
  const NotificationsModule = await import('expo-notifications');
  await NotificationsModule.scheduleNotificationAsync({
    identifier: PLAYING_NOTIFICATION_ID,
    content: {
      title: `${t('Adhan', 'اذان')} — ${prayerName}`,
      body: t('Tap Stop to end the adhan.', 'اذان بند کرنے کے لیے روکیں دبائیں۔'),
      categoryIdentifier: ADHAN_CATEGORY_ID,
      sticky: true,
      priority: NotificationsModule.AndroidNotificationPriority.MAX,
      ...(Platform.OS === 'android'
        ? {
            channelId: CHANNEL_DEFAULT,
            ongoing: true,
          }
        : {}),
    },
    trigger: null,
  });
}

export async function dismissPlayingNotification() {
  try {
    await Notifications.dismissNotificationAsync(PLAYING_NOTIFICATION_ID);
    await Notifications.cancelScheduledNotificationAsync(PLAYING_NOTIFICATION_ID);
  } catch {
    // ignore
  }
}

function isAdhanPayload(data: Record<string, unknown> | undefined): boolean {
  return data?.type === 'adhan';
}

export function registerAdhanNotificationHandlers() {
  if (isExpoGo || handlersRegistered) return;
  handlersRegistered = true;

  Notifications.addNotificationReceivedListener((notification) => {
    if (notification.request.identifier === PLAYING_NOTIFICATION_ID) return;

    const data = notification.request.content.data as Record<string, unknown>;
    if (!isAdhanPayload(data)) return;

    const prayerName = String(data.prayerName ?? data.prayer ?? 'Prayer');
    const volume = Number(data.volume ?? 80);
    const sound = String(data.sound ?? data.prayer ?? '');

    void (async () => {
      await playAdhan(sound, volume);
      await showPlayingNotification(prayerName);
    })();
  });

  Notifications.addNotificationResponseReceivedListener((response) => {
    const actionId = response.actionIdentifier;
    const data = response.notification.request.content.data as Record<string, unknown>;

    if (actionId === STOP_ADHAN_ACTION) {
      void (async () => {
        await stopAdhan();
        await dismissPlayingNotification();
      })();
    } else if (isAdhanPayload(data)) {
      const volume = Number(data.volume ?? 80);
      const sound = String(data.sound ?? data.prayer ?? '');
      void playAdhan(sound, volume);
    }
  });
}
