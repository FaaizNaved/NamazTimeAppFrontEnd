import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { isExpoGo } from '@/utils/runtime';

/** Opens the matching dua when its reminder is tapped, also when that launched the app. */
export function useDuaReminderNavigation() {
  const router = useRouter();

  useEffect(() => {
    if (isExpoGo) return;
    let lastHandled = '';

    const open = (response: Notifications.NotificationResponse | null) => {
      const data = response?.notification.request.content.data;
      if (!response || data?.type !== 'dua' || typeof data.duaId !== 'string') return;
      // The launching tap can arrive both ways below; open it once.
      const key = `${response.notification.request.identifier}@${response.notification.date}`;
      if (key === lastHandled) return;
      lastHandled = key;
      Notifications.clearLastNotificationResponse();
      router.push({ pathname: '/(main)/duas/[id]', params: { id: data.duaId } });
    };

    open(Notifications.getLastNotificationResponse());
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [router]);
}
