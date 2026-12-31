import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { performLocalAlarmScheduling } from '@/services/notification-service';
import { AppSettings, SavedLocation, storageService } from '@/services/storage-service';

/** The saved settings and place, and a way to change a setting that also updates the waiting alarms. */
export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [location, setLocation] = useState<SavedLocation | null>(null);

  useFocusEffect(
    useCallback(() => {
      void storageService.getSettings().then(setSettings);
      void storageService.getLocation().then(setLocation);
      void performLocalAlarmScheduling(); // the city may have just been changed
    }, [])
  );

  const change = async (changes: Partial<AppSettings>) => {
    setSettings(await storageService.saveSettings(changes));
    await performLocalAlarmScheduling();
  };

  return { settings, location, change };
}
