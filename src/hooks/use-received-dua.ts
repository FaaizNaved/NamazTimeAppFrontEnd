import { useEffect } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { onReceived, receive, takeReceived } from '@/services/dua-share';
import { getTranslate } from '@/services/language';

/** Adds a dua someone sent, from its link or file, and shows it. */
export function useReceivedDua() {
  const router = useRouter();

  useEffect(() => {
    const open = async () => {
      const uri = takeReceived();
      if (!uri) return;
      const received = await receive(uri).catch(() => null);
      if (!received) {
        const t = getTranslate();
        Alert.alert(
          t('No dua found', 'کوئی دعا نہیں ملی'),
          t(
            'This link or file has no dua from Namaz Time, or part of it is missing. Ask for it again.',
            'اس لنک یا فائل میں نماز ٹائم کی دعا نہیں ہے، یا کچھ حصہ غائب ہے۔ دوبارہ منگوائیں۔'
          )
        );
      } else if ('libraryId' in received) {
        router.push({ pathname: '/(main)/library/[id]', params: { id: received.libraryId } });
      } else {
        router.push({
          pathname: '/(main)/duas/[id]',
          params: { id: received.duaId, received: received.isNew ? 'new' : 'saved' },
        });
      }
    };
    void open();
    return onReceived(() => void open());
  }, [router]);
}
