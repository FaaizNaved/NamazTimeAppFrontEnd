import { useEffect } from 'react';
import { Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { File } from 'expo-file-system';
import { useShareIntent } from 'expo-share-intent';
import { keepReceived } from '@/services/dua-share';
import { getTranslate } from '@/services/language';
import { keepShared, toFileUri, toSharedDua } from '@/services/shared-content';
import { isExpoGo } from '@/utils/runtime';

function isReadable(uri: string): boolean {
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

/** Opens Add dua with whatever another app shared to Namaz Time, also when that launched the app. */
export function useSharedContent() {
  const router = useRouter();
  const { hasShareIntent, shareIntent, resetShareIntent, error } = useShareIntent({
    disabled: isExpoGo || Platform.OS !== 'android',
    resetOnBackground: false,
  });

  useEffect(() => {
    if (!hasShareIntent && !error) return;
    // Not shared but opened: a dua file, which +native-intent already took.
    if (error?.includes('action.VIEW')) {
      resetShareIntent();
      return;
    }
    // A dua someone sent as a file, shared here instead of opened.
    const other = shareIntent.files?.find((file) => !file.mimeType?.startsWith('image/'));
    if (other) {
      resetShareIntent();
      keepReceived(toFileUri(other.path));
      return;
    }
    const images = (shareIntent.files ?? [])
      .filter((file) => file.mimeType?.startsWith('image/'))
      .map((file) => toFileUri(file.path))
      .filter(isReadable);
    const dua = toSharedDua(shareIntent.text ?? '', images);
    // Clear it first, so the same thing is not opened twice.
    resetShareIntent();

    if (dua) {
      router.push({ pathname: '/(main)/duas/edit', params: { shared: keepShared(dua) } });
      return;
    }
    const t = getTranslate();
    Alert.alert(
      t('Could not open what you shared', 'شیئر کی گئی چیز نہیں کھل سکی'),
      t('Please share a link, text or a picture.', 'براہ کرم لنک، متن یا تصویر شیئر کریں۔')
    );
    // resetShareIntent is a new function on every render; only new content matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasShareIntent, shareIntent, error, router]);
}
