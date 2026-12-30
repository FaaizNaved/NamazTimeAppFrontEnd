import React, { useCallback, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDrawer } from '@/components/common/drawer-context';
import { ScreenHeader } from '@/components/common/screen-header';
import { BorderRadius, Colors, Shadows, Spacing } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { countToday, Dua, duaStorage, duaTitle, mediaUri } from '@/services/dua-storage';
import { formatTime } from '@/utils/dua-format';

export default function DuasScreen() {
  const router = useRouter();
  const { toggleDrawer } = useDrawer();
  const theme = Colors[useAppColorScheme()];
  const [duas, setDuas] = useState<Dua[]>([]);

  useFocusEffect(
    useCallback(() => {
      setDuas(duaStorage.list());
    }, [])
  );

  const addDua = () => router.push('/(main)/duas/edit');

  const renderDua = ({ item }: { item: Dua }) => {
    const count = countToday(item);
    const done = count >= item.target;
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/(main)/duas/[id]', params: { id: item.id } })}
        style={[styles.card, { backgroundColor: theme.card, borderColor: theme.borderLight }]}
      >
        {item.image ? (
          <Image source={{ uri: mediaUri(item.image) }} style={styles.thumbnail} />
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
            {duaTitle(item)}
          </Text>
          <Text style={{ color: theme.textSecondary, fontSize: 13 }} numberOfLines={1}>
            {item.times.length > 0 ? item.times.map(formatTime).join(' · ') : 'No reminder'}
          </Text>
        </View>
        <View
          style={[styles.badge, { backgroundColor: (done ? theme.success : theme.accent) + '22' }]}
        >
          {done ? <Ionicons name="checkmark" size={14} color={theme.success} /> : null}
          <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>
            {count}/{item.target}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="My Duas"
        left={{ icon: 'menu', label: 'Menu', onPress: toggleDrawer }}
        right={{ icon: 'add', label: 'Add dua', onPress: addDua }}
      />
      <FlatList
        data={duas}
        keyExtractor={(item) => item.id}
        renderItem={renderDua}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="heart-outline" size={56} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No duas saved yet</Text>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Saw a nice dua on Instagram, YouTube or Facebook? Save its link, a picture, the video
              or just the words, and get reminded to read it.
            </Text>
            <TouchableOpacity
              onPress={addDua}
              accessibilityRole="button"
              style={[styles.emptyButton, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.emptyButtonText}>Add your first dua</Text>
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
  empty: { alignItems: 'center', paddingTop: Spacing.xxxl, paddingHorizontal: Spacing.lg },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginTop: Spacing.lg },
  emptyText: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: Spacing.sm },
  emptyButton: {
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  emptyButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
