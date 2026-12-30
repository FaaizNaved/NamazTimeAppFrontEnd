import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Dua, duaStorage, duaTitle } from '@/services/dua-storage';
import { DUA_NOTIFICATION_PREFIX, notificationService } from '@/services/notification-service';
import { isExpoGo } from '@/utils/runtime';

const CHANNEL_DUA = 'dua_reminder';

async function setupChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_DUA, {
    name: 'Dua reminders',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 150, 250],
  });
}

async function cancelWithPrefix(prefix: string) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((item) => item.identifier.startsWith(prefix))
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier))
  );
}

async function schedule(dua: Dua) {
  for (const time of dua.times) {
    const [hour, minute] = time.split(':').map(Number);
    await Notifications.scheduleNotificationAsync({
      identifier: `${DUA_NOTIFICATION_PREFIX}${dua.id}-${time}`,
      content: {
        title: `Dua reminder — ${duaTitle(dua)}`,
        body: dua.target === 1 ? 'Time to read your dua.' : `Time to read it ${dua.target} times.`,
        sound: 'default',
        data: { type: 'dua', duaId: dua.id },
      },
      // Repeats every day on the phone itself: no internet or server needed.
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: CHANNEL_DUA,
      },
    });
  }
}

export const duaReminders = {
  /**
   * Replaces the reminders of one dua with its current times.
   * Returns false when reminders are wanted but notifications are not allowed.
   */
  update: async (dua: Dua): Promise<boolean> => {
    if (isExpoGo) return dua.times.length === 0;
    await cancelWithPrefix(`${DUA_NOTIFICATION_PREFIX}${dua.id}-`);
    if (dua.times.length === 0) return true;
    await setupChannel();
    if (!(await notificationService.requestPermissions())) return false;
    await schedule(dua);
    return true;
  },

  cancel: async (duaId: string) => {
    if (isExpoGo) return;
    await cancelWithPrefix(`${DUA_NOTIFICATION_PREFIX}${duaId}-`);
  },

  /** On launch: restores anything missing, e.g. if notifications were allowed later. */
  syncAll: async () => {
    if (isExpoGo) return;
    const duas = duaStorage.list().filter((dua) => dua.times.length > 0);
    if (duas.length === 0) return;
    await setupChannel();
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) return;
    // Same identifiers, so this replaces existing reminders and never doubles them.
    for (const dua of duas) await schedule(dua);
  },
};
