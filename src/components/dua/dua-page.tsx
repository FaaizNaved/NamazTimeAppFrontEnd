import React, { useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { isAudioFile, MediaPlayer } from '@/components/dua/media-player';
import { prayerLabel } from '@/constants/prayers';
import { BorderRadius, Colors, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { Dua, mediaUri } from '@/services/dua-storage';
import { formatTime, linkSource } from '@/utils/dua-format';

function DuaPicture({ uri }: { uri: string }) {
  const [ratio, setRatio] = useState(1);
  return (
    <Image
      source={{ uri }}
      style={[styles.image, { aspectRatio: ratio }]}
      resizeMode="contain"
      onLoad={({ nativeEvent: { source } }) => {
        if (source?.width && source.height) setRatio(source.width / source.height);
      }}
    />
  );
}

interface DuaPageProps {
  dua: Dua;
  width: number;
  /** Only the page on screen gets players, so sound stops after swiping away. */
  active: boolean;
  onDelete: () => void;
}

/** One dua. Scroll down for all its pictures; the parent swipes between duas. */
export function DuaPage({ dua, width, active, onDelete }: DuaPageProps) {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();

  return (
    <ScrollView style={{ width }} contentContainerStyle={styles.content}>
      {dua.text ? (
        <Text selectable style={[styles.text, { color: theme.text }]}>
          {dua.text}
        </Text>
      ) : null}
      {dua.urdu ? (
        <Text selectable style={[styles.urdu, { color: theme.text }]}>
          {dua.urdu}
        </Text>
      ) : null}
      {dua.notes ? (
        <Text selectable style={[styles.notes, { color: theme.textSecondary }]}>
          {dua.notes}
        </Text>
      ) : null}

      {dua.images.map((image) => (
        <DuaPicture key={image} uri={mediaUri(image)} />
      ))}

      {dua.clip && active ? (
        <MediaPlayer uri={mediaUri(dua.clip)} audioOnly={isAudioFile(dua.clip)} />
      ) : null}
      {dua.recording && active ? (
        <View>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            {t('RECORDING', 'ریکارڈنگ')}
          </Text>
          <MediaPlayer uri={mediaUri(dua.recording)} audioOnly />
        </View>
      ) : null}

      {dua.prayers.length > 0 ? (
        <View style={styles.row}>
          <Ionicons name="moon-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.rowText, { color: theme.textSecondary }]}>
            {t('After namaz', 'نماز کے بعد')}:{' '}
            {dua.prayers.map((key) => prayerLabel(key, t)).join(', ')}
          </Text>
        </View>
      ) : null}
      <View style={styles.row}>
        <Ionicons name="alarm-outline" size={20} color={theme.textSecondary} />
        <Text style={[styles.rowText, { color: theme.textSecondary }]}>
          {dua.times.length > 0
            ? `${t('Every day', 'روزانہ')}: ${dua.times.map(formatTime).join(', ')}`
            : t('No reminder', 'کوئی یاد دہانی نہیں')}
        </Text>
      </View>

      {dua.link ? (
        <TouchableOpacity
          onPress={() =>
            Linking.openURL(dua.link).catch(() => 
              Alert.alert(t('Could not open the link', 'لنک نہیں کھل سکا'), dua.link)
            )
          }
          accessibilityRole="link"
          style={styles.row}
        >
          <Ionicons name="open-outline" size={20} color={theme.primary} />
          <Text style={[styles.rowText, { color: theme.primary }]}>
            {t(`Open on ${linkSource(dua.link)}`, `${linkSource(dua.link)} پر کھولیں`)}
          </Text>
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity onPress={onDelete} accessibilityRole="button" style={styles.row}>
        <Ionicons name="trash-outline" size={20} color={theme.error} />
        <Text style={[styles.rowText, { color: theme.error }]}>
          {t('Delete dua', 'دعا حذف کریں')}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  image: { width: '100%', borderRadius: BorderRadius.md, marginBottom: Spacing.md },
  text: { fontSize: 26, lineHeight: 46, textAlign: 'center', marginVertical: Spacing.lg },
  urdu: {
    fontSize: 21,
    lineHeight: 40,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: Spacing.lg,
  },
  notes: { fontSize: 16, lineHeight: 24, textAlign: 'center', marginBottom: Spacing.lg },
  label: { fontSize: 12, fontWeight: '700', marginTop: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 48 },
  rowText: { flex: 1, fontSize: 15, fontWeight: '500' },
});
