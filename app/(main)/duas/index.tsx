import React, { useCallback, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { PrayerChips } from '@/components/dua/prayer-chips';
import { isPrayerKey, PrayerKey } from '@/constants/prayers';
import { ScreenHeader } from '@/components/common/screen-header';
import { BorderRadius, Shadows, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { keepReceived } from '@/services/dua-share';
import { Dua, duaStorage, duaTitle, mediaUri, progressToday } from '@/services/dua-storage';
import { formatTime } from '@/utils/dua-format';

export default function DuasScreen() {
  const router = useRouter();
  const t = useTranslate();
  const theme = useAppColors();
  const params = useLocalSearchParams<{ prayer?: string }>();
  const [prayer, setPrayer] = useState<PrayerKey | null>(
    isPrayerKey(params.prayer) ? params.prayer : null
  );
  const [duas, setDuas] = useState<Dua[]>([]);

  useFocusEffect(
    useCallback(() => {
      setDuas(duaStorage.list(prayer));
    }, [prayer])
  );

  const addDua = () => router.push({ pathname: '/(main)/duas/edit', params: prayer ? { prayer } : {} });

  /** For phones that do not offer this app when the file is tapped. */
  const openFile = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (!picked.canceled) keepReceived(picked.assets[0].uri);
  };

  const renderDua = ({ item }: { item: Dua }) => {
    const { count, total } = progressToday(item, prayer);
    const done = count >= total;
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: '/(main)/duas/[id]',
            params: prayer ? { id: item.id, prayer } : { id: item.id },
          })
        }
        style={[styles.card, { backgroundColor: theme.card, borderColor: theme.borderLight }]}
      >
        {item.images.length > 0 ? (
          <Image source={{ uri: mediaUri(item.images[0]) }} style={styles.thumbnail} />
        ) : (
          <View
            style={[
              styles.thumbnail,
              styles.thumbnailIcon,
              { backgroundColor: theme.primary + '15' },
            ]}
          >
            <Ionicons name="heart" size={24} color={theme.primary} />
          </View>
        )}
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>
            {duaTitle(item, t)}
          </Text>
          <Text style={{ color: theme.textSecondary, fontSize: 13 }} numberOfLines={1}>
            {item.times.length > 0
              ? item.times.map(formatTime).join(' · ')
              : t('No reminder', 'کوئی یاد دہانی نہیں')}
          </Text>
        </View>
        <View
          style={[styles.badge, { backgroundColor: (done ? theme.success : theme.accent) + '22' }]}
        >
          {done ? <Ionicons name="checkmark" size={14} color={theme.success} /> : null}
          <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
            {count}/{total}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('My Duas', 'میری دعائیں')}
        right={{ icon: 'add', label: t('Add dua', 'دعا شامل کریں'), onPress: addDua }}
      />
      <FlatList
        data={duas}
        keyExtractor={(item) => item.id}
        renderItem={renderDua}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.filter}>
            <PrayerChips
              first={{ label: t('All', 'سب'), selected: !prayer, onPress: () => setPrayer(null) }}
              selected={prayer ? [prayer] : []}
              onPress={setPrayer}
            />
          </View>
        }
        ListFooterComponent={
          <TouchableOpacity onPress={openFile} accessibilityRole="button" style={styles.openFile}>
            <Ionicons name="document-attach-outline" size={20} color={theme.primary} />
            <Text style={[styles.openFileText, { color: theme.primary }]}>
              {t('Open a dua file someone sent you', 'کسی کی بھیجی ہوئی دعا کی فائل کھولیں')}
            </Text>
          </TouchableOpacity>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="heart-outline" size={56} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {prayer
                ? t('No duas for this namaz yet.', 'اس نماز کے لیے ابھی کوئی دعا نہیں۔')
                : t('No duas saved yet.', 'ابھی کوئی دعا محفوظ نہیں۔')}
            </Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {t(
                'Saw a nice dua on Instagram, YouTube or Facebook? Save its link, a picture, the video or just the words, and get reminded to read it.',
                'انسٹاگرام، یوٹیوب یا فیس بک پر اچھی دعا دیکھی؟ اس کا لنک، تصویر، ویڈیو یا الفاظ محفوظ کریں، ہم پڑھنا یاد دلائیں گے۔'
              )}
            </Text>
            <TouchableOpacity
              onPress={addDua}
              accessibilityRole="button"
              style={[styles.emptyButton, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.emptyButtonText}>
                {t('Add dua', 'دعا شامل کریں')}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  filter: { marginBottom: Spacing.lg },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
    ...Shadows.sm,
  },
  thumbnail: { width: 52, height: 52, borderRadius: BorderRadius.md },
  thumbnailIcon: { alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, marginHorizontal: Spacing.md, gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  openFile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 48,
    marginTop: Spacing.lg,
  },
  openFileText: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  empty: { alignItems: 'center', paddingTop: Spacing.xxxl, paddingHorizontal: Spacing.lg },
  emptyTitle: {
    textAlign: 'center', fontSize: 18, fontWeight: '700', marginTop: Spacing.lg },
  emptyText: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: Spacing.sm },
  emptyButton: {
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  emptyButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
