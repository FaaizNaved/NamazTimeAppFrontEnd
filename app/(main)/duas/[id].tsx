import React, { useCallback, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '@/components/common/screen-header';
import { isAudioFile, MediaPlayer } from '@/components/dua/media-player';
import { BorderRadius, Colors, Shadows, Spacing } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { duaReminders } from '@/services/dua-reminders';
import { countToday, Dua, duaStorage, duaTitle, mediaUri } from '@/services/dua-storage';
import { formatTime, linkSource } from '@/utils/dua-format';

export default function DuaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = Colors[useAppColorScheme()];
  const [dua, setDua] = useState<Dua | null>(null);
  const [imageRatio, setImageRatio] = useState(1);

  useFocusEffect(
    useCallback(() => {
      setDua(duaStorage.get(id));
    }, [id])
  );

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(main)/duas'));

  if (!dua) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <ScreenHeader title="Dua" left={{ icon: 'arrow-back', label: 'Back', onPress: goBack }} />
        <Text style={[styles.missing, { color: theme.textSecondary }]}>
          This dua is no longer saved.
        </Text>
      </View>
    );
  }

  const count = countToday(dua);
  const done = count >= dua.target;

  const changeCount = (next: number) => {
    setDua(duaStorage.setCount(dua.id, next));
    if (next === dua.target) Vibration.vibrate(200);
  };

  const confirmDelete = () => {
    Alert.alert('Delete dua', 'This removes the dua, its files and its reminders.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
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
        title={duaTitle(dua)}
        left={{ icon: 'arrow-back', label: 'Back', onPress: goBack }}
        right={{
          icon: 'create-outline',
          label: 'Edit dua',
          onPress: () => router.push({ pathname: '/(main)/duas/edit', params: { id: dua.id } }),
        }}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {dua.image ? (
          <Image
            source={{ uri: mediaUri(dua.image) }}
            style={[styles.image, { aspectRatio: imageRatio }]}
            resizeMode="contain"
            onLoad={({ nativeEvent: { source } }) => {
              if (source?.width && source.height) setImageRatio(source.width / source.height);
            }}
          />
        ) : null}

        {dua.text ? (
          <Text selectable style={[styles.text, { color: theme.text }]}>
            {dua.text}
          </Text>
        ) : null}
        {dua.notes ? (
          <Text selectable style={[styles.notes, { color: theme.textSecondary }]}>
            {dua.notes}
          </Text>
        ) : null}

        {dua.clip ? (
          <MediaPlayer uri={mediaUri(dua.clip)} audioOnly={isAudioFile(dua.clip)} />
        ) : null}
        {dua.recording ? (
          <View>
            <Text style={[styles.label, { color: theme.textSecondary }]}>RECORDING</Text>
            <MediaPlayer uri={mediaUri(dua.recording)} audioOnly />
          </View>
        ) : null}

        {dua.link ? (
          <TouchableOpacity
            onPress={() =>
              Linking.openURL(dua.link).catch(() =>
                Alert.alert('Could not open the link', dua.link)
              )
            }
            accessibilityRole="link"
            style={styles.row}
          >
            <Ionicons name="open-outline" size={20} color={theme.primary} />
            <Text style={[styles.rowText, { color: theme.primary }]}>
              Open on {linkSource(dua.link)}
            </Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.row}>
          <Ionicons name="alarm-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.rowText, { color: theme.textSecondary }]}>
            {dua.times.length > 0
              ? `Every day at ${dua.times.map(formatTime).join(', ')}`
              : 'No reminder set'}
          </Text>
        </View>

        <TouchableOpacity onPress={confirmDelete} accessibilityRole="button" style={styles.row}>
          <Ionicons name="trash-outline" size={20} color={theme.error} />
          <Text style={[styles.rowText, { color: theme.error }]}>Delete dua</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={[styles.counter, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <TouchableOpacity
          onPress={() => changeCount(count + 1)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`Count one more. ${count} of ${dua.target} read today`}
          style={[
            styles.countButton,
            { backgroundColor: done ? theme.success : theme.primary, ...Shadows.md },
          ]}
        >
          <Text style={styles.countText}>
            {count} / {dua.target}
          </Text>
          <Text style={styles.countHint}>
            {done ? 'Done for today' : 'Tap each time you read it'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => changeCount(count - 1)}
          disabled={count === 0}
          accessibilityRole="button"
          accessibilityLabel="Undo one"
          style={[styles.undo, { borderColor: theme.border, opacity: count === 0 ? 0.4 : 1 }]}
        >
          <Ionicons name="arrow-undo" size={22} color={theme.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  missing: { textAlign: 'center', marginTop: Spacing.xxxl, fontSize: 16 },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  image: { width: '100%', borderRadius: BorderRadius.md },
  text: { fontSize: 26, lineHeight: 46, textAlign: 'center', marginVertical: Spacing.lg },
  notes: { fontSize: 16, lineHeight: 24, textAlign: 'center', marginBottom: Spacing.lg },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1, marginTop: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 48 },
  rowText: { flex: 1, fontSize: 15, fontWeight: '500' },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    borderTopWidth: 1,
  },
  countButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  countText: { color: '#FFFFFF', fontSize: 28, fontWeight: '700' },
  countHint: { color: '#FFFFFF', fontSize: 13, marginTop: 2 },
  undo: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
