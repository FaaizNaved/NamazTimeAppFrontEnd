import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  I18nManager,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '@/components/common/screen-header';
import { DuaPage } from '@/components/dua/dua-page';
import { PrayerChips } from '@/components/dua/prayer-chips';
import { isPrayerKey, PrayerKey } from '@/constants/prayers';
import { BorderRadius, Shadows, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { duaReminders } from '@/services/dua-reminders';
import { hasMedia, hasWords, shareDuaFile, shareDuaLink } from '@/services/dua-share';
import { countToday, Dua, duaStorage, duaTitle } from '@/services/dua-storage';

/** Swipe left or right to move between duas; only one namaz's duas when `prayer` is given. */
export default function DuaScreen() {
  const params = useLocalSearchParams<{ id: string; prayer?: string; received?: string }>();
  const prayer = isPrayerKey(params.prayer) ? params.prayer : null;
  const router = useRouter();
  const theme = useAppColors();
  const t = useTranslate();
  const { width } = useWindowDimensions();
  const [duas, setDuas] = useState<Dua[]>(() => duaStorage.list(prayer));
  const [currentId, setCurrentId] = useState(params.id);
  // Must not change later: a new value would make the list jump while swiping.
  const [firstIndex] = useState(() =>
    Math.max(
      0,
      duas.findIndex((item) => item.id === params.id)
    )
  );
  const [chosenPrayer, setChosenPrayer] = useState<PrayerKey | null>(prayer);

  useFocusEffect(
    useCallback(() => {
      setDuas(duaStorage.list(prayer));
    }, [prayer])
  );

  // The counter must always belong to the dua on screen, so follow the scroll itself.
  const handleScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    const offset = I18nManager.isRTL
      ? contentSize.width - contentOffset.x - layoutMeasurement.width
      : contentOffset.x;
    const visible = duas[Math.round(offset / width)];
    if (visible && visible.id !== currentId) setCurrentId(visible.id);
  };

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(main)/duas'));

  const index = duas.findIndex((item) => item.id === currentId);
  const dua = duas[index];

  if (!dua) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <ScreenHeader title={t('Dua', 'دعا')} left={{ icon: 'arrow-back', label: t('Back', 'واپس'), onPress: goBack }} />
        <Text style={[styles.missing, { color: theme.textSecondary }]}>
          {t('This dua is no longer in this list.', 'یہ دعا اب اس فہرست میں نہیں ہے۔')}
        </Text>
      </View>
    );
  }

  // A dua read after several namaz is counted separately for each of them.
  const slot =
    chosenPrayer && dua.prayers.includes(chosenPrayer)
      ? chosenPrayer
      : (dua.prayers.find((key) => countToday(dua, key) < dua.target) ?? dua.prayers[0] ?? null);
  const count = countToday(dua, slot);
  const done = count >= dua.target;

  const changeCount = (next: number) => {
    // Stay on this namaz when its count completes, instead of jumping to the next one.
    if (slot) setChosenPrayer(slot);
    duaStorage.setCount(dua.id, slot, next);
    setDuas(duaStorage.list(prayer));
    if (next === dua.target) Vibration.vibrate(200);
  };

  const send = async (share: (dua: Dua) => Promise<unknown>) => {
    try {
      if ((await share(dua)) === false) {
        Alert.alert(
          t('Part of it was too big', 'کچھ حصہ بہت بڑا تھا'),
          t('The video or a picture was left out.', 'ویڈیو یا کوئی تصویر شامل نہیں ہوئی۔')
        );
      }
    } catch {
      Alert.alert(t('Could not share this dua', 'یہ دعا شیئر نہیں ہو سکی'));
    }
  };

  const shareDua = () => {
    if (!hasMedia(dua)) {
      void send(shareDuaLink);
      return;
    }
    if (!hasWords(dua)) {
      void send(shareDuaFile);
      return;
    }
    Alert.alert(
      t('Share dua', 'دعا شیئر کریں'),
      t(
        'A link carries only the words. A file also carries the pictures, video and sound.',
        'لنک میں صرف الفاظ جاتے ہیں۔ فائل میں تصویریں، ویڈیو اور آواز بھی جاتی ہیں۔'
      ),
      [
        { text: t('Cancel', 'منسوخ'), style: 'cancel' },
        { text: t('Link', 'لنک'), onPress: () => void send(shareDuaLink) },
        { text: t('File', 'فائل'), onPress: () => void send(shareDuaFile) },
      ]
    );
  };

  const confirmDelete = () => {
    Alert.alert(
      t('Delete dua', 'دعا حذف کریں'),
      t(
        'This removes the dua, its files and its reminders.',
        'دعا، اس کی فائلیں اور یاد دہانی سب حذف ہو جائیں گی۔'
      ),
      [
      { text: t('Cancel', 'منسوخ'), style: 'cancel' },
      {
        text: t('Delete', 'حذف کریں'),
        style: 'destructive',
        onPress: async () => {
          duaStorage.remove(dua.id);
          await duaReminders.cancel(dua.id).catch(() => {});
          goBack();
        },
      },
    ]);
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={duaTitle(dua, t)}
        left={{ icon: 'arrow-back', label: t('Back', 'واپس'), onPress: goBack }}
        right={{
          icon: 'create-outline',
          label: t('Edit dua', 'دعا میں ترمیم'),
          onPress: () => router.push({ pathname: '/(main)/duas/edit', params: { id: dua.id } }),
        }}
      />

      {params.received && currentId === params.id ? (
        <View style={[styles.received, { backgroundColor: theme.success + '22' }]}>
          <Ionicons name="checkmark-circle" size={20} color={theme.success} />
          <Text style={[styles.receivedText, { color: theme.text }]}>
            {params.received === 'new'
              ? t('Added to My Duas', 'میری دعاؤں میں شامل ہو گئی')
              : t('Already in My Duas', 'پہلے سے میری دعاؤں میں ہے')}
          </Text>
        </View>
      ) : null}

      {duas.length > 1 ? (
        <Text style={[styles.position, { color: theme.textSecondary }]}>
          {index + 1} / {duas.length} · {t('Swipe for next', 'اگلی کے لیے سوائپ کریں')}
        </Text>
      ) : null}

      <FlatList
        style={styles.pages}
        data={duas}
        extraData={currentId}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={firstIndex}
        getItemLayout={(_data, i) => ({ length: width, offset: width * i, index: i })}
        initialNumToRender={1}
        windowSize={3}
        keyExtractor={(item) => item.id}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        renderItem={({ item }) => (
          <DuaPage
            dua={item}
            width={width}
            active={item.id === currentId}
            onDelete={confirmDelete}
          />
        )}
      />

      <View style={[styles.bottom, { backgroundColor: theme.card, borderColor: theme.border }]}>
        {dua.prayers.length > 1 && slot ? (
          <PrayerChips prayers={dua.prayers} selected={[slot]} onPress={setChosenPrayer} />
        ) : null}
        <View style={styles.counter}>
          <TouchableOpacity
            onPress={() => changeCount(count + 1)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={t(
              `Count one more. ${count} of ${dua.target} read today`,
              `ایک اور گنیں۔ آج ${dua.target} میں سے ${count} بار پڑھی`
            )}
            style={[
              styles.countButton,
              { backgroundColor: done ? theme.success : theme.primary, ...Shadows.md },
            ]}
          >
            <Text style={styles.countText}>
              {count} / {dua.target}
            </Text>
            <Text style={styles.countHint}>
              {done
                ? t('Done', 'مکمل')
                : t('Tap each time you read it', 'ہر بار پڑھنے پر دبائیں')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => changeCount(count - 1)}
            disabled={count === 0}
            accessibilityRole="button"
            accessibilityLabel={t('Undo one', 'ایک کم کریں')}
            style={[styles.undo, { borderColor: theme.border, opacity: count === 0 ? 0.4 : 1 }]}
          >
            <Ionicons name="arrow-undo" size={22} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={shareDua}
            accessibilityRole="button"
            accessibilityLabel={t('Share dua', 'دعا شیئر کریں')}
            style={[styles.undo, { borderColor: theme.primary }]}
          >
            <Ionicons name="share-social-outline" size={22} color={theme.primary} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  missing: { textAlign: 'center', marginTop: Spacing.xxxl, fontSize: 16 },
  position: { textAlign: 'center', fontSize: 13, fontWeight: '600', paddingTop: Spacing.md },
  received: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    margin: Spacing.lg,
    marginBottom: 0,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  receivedText: { fontSize: 15, fontWeight: '600' },
  pages: { flex: 1 },
  bottom: {
    gap: Spacing.md,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    borderTopWidth: 1,
  },
  counter: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  countButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  countText: { color: '#FFFFFF', fontSize: 28, fontWeight: '700' },
  countHint: {
    textAlign: 'center', color: '#FFFFFF', fontSize: 13, marginTop: 2 },
  undo: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
