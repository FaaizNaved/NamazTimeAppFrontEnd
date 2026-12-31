import React, { useCallback, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SettingItem, SettingsPage, SwitchRow } from '@/components/settings/settings-ui';
import { useTranslate } from '@/contexts/language-context';
import { useAppSettings } from '@/hooks/use-app-settings';
import { notificationService, setAdhanEnabled } from '@/services/notification-service';
import { storageService } from '@/services/storage-service';

const TEST_SECONDS = 15;

export default function AdhanSettings() {
  const t = useTranslate();
  const { settings, change } = useAppSettings();
  const [adhanOn, setAdhanOn] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void storageService.getAdhanEnabled().then(setAdhanOn);
    }, [])
  );

  const toggleAdhan = (on: boolean) => {
    setAdhanOn(on);
    setAdhanEnabled(on).catch(() => {});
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
                    'At prayer times it stays silent until you turn on "Play adhan".',
                    'نماز کے وقت اذان تب بجے گی جب آپ "اذان چلائیں" آن کریں گے۔'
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
        'First check that "Play adhan" is on. Some phones (Xiaomi, Oppo, Vivo, Realme, Samsung) stop alarms to save battery. In the app settings, set Battery to "Unrestricted", allow Autostart, and turn notifications on. Also check that the alarm volume is up.',
        'پہلے دیکھیں کہ "اذان چلائیں" آن ہے۔ کچھ فون (Xiaomi، Oppo، Vivo، Realme، Samsung) بیٹری بچانے کے لیے الارم روک دیتے ہیں۔ ایپ کی سیٹنگز میں بیٹری کو "Unrestricted" کریں، Autostart کی اجازت دیں اور اطلاعات آن کریں۔ الارم کی آواز بھی چیک کریں۔'
      ),
      [{ text: t('Close', 'بند کریں') }, { text: t('Open app settings', 'ایپ کی سیٹنگز کھولیں'), onPress: () => Linking.openSettings() }]
    );
  };

  return (
    <SettingsPage title={t('Adhan and reminders', 'اذان اور یاد دہانی')}>
      {settings && (
        <>
          <SwitchRow
            label={t('Play adhan', 'اذان چلائیں')}
            subtitle={t(
              'Off: only a silent notification at prayer times.',
              'بند ہو تو نماز کے وقت صرف خاموش اطلاع آئے گی۔'
            )}
            value={adhanOn}
            onChange={toggleAdhan}
          />
          <SwitchRow
            label={t('Have you prayed?', 'کیا آپ نے نماز پڑھ لی؟')}
            subtitle={t(
              'Reminds you before a prayer time ends, unless you marked it as prayed.',
              'نماز کا وقت ختم ہونے سے پہلے یاد دلاتا ہے، اگر آپ نے پڑھنے کا نشان نہ لگایا ہو۔'
            )}
            value={settings.prayedReminder}
            onChange={(on) => change({ prayedReminder: on })}
          />
        </>
      )}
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
    </SettingsPage>
  );
}
