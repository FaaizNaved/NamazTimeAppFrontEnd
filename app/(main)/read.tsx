import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import { getParaRows, getSurahRows, getSurahs, PARA_NAMES, ReaderRow, rowKey } from '@/services/quran';
import { downloadRows, isDownloaded, quranPlayer, usePlayer } from '@/services/quran-player';
import { AppSettings, storageService, TranslationLanguage } from '@/services/storage-service';

const LANGUAGES: { value: TranslationLanguage; label: string }[] = [
  { value: 'ur', label: 'اردو' },
  { value: 'en', label: 'English' },
  { value: 'none', label: 'Arabic only' },
];

const EVERY: { value: AppSettings['translateEvery']; label: string }[] = [
  { value: 1, label: 'Each ayah' },
  { value: 5, label: '5 ayahs' },
  { value: 0, label: 'Full surah' },
];

export default function ReadScreen() {
  const params = useLocalSearchParams<{ surah?: string; para?: string; autoplay?: string; from?: string }>();
  const theme = Colors[useAppColorScheme()];
  const player = usePlayer();
  const list = useRef<FlatList<ReaderRow>>(null);

  const para = Number(params.para) || 0;
  const surah = Math.min(114, Math.max(1, Number(params.surah) || 1));
  const rows = useMemo(() => (para ? getParaRows(para) : getSurahRows(surah)), [para, surah]);
  const title = para ? `Para ${para}` : `Surah ${getSurahs()[surah - 1].en}`;
  const subtitle = para ? PARA_NAMES[para - 1] : getSurahs()[surah - 1].meaning;

  const link = para ? `para=${para}` : `surah=${surah}`;

  const [options, setOptions] = useState<AppSettings | null>(null);
  const [saved, setSaved] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  useEffect(() => {
    void storageService.getSettings().then((settings) => {
      setOptions(settings);
      setSaved(isDownloaded(rows, settings.translation));
      const from = Math.max(0, rows.findIndex((r) => rowKey(r) === params.from));
      if (params.autoplay) void quranPlayer.play(title, link, rows, settings, from);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  const isThis = player.current !== null && player.title === title;
  const playingIndex = isThis ? rows.findIndex((r) => rowKey(r) === player.current) : -1;
  useEffect(() => {
    if (playingIndex > 0) {
      list.current?.scrollToIndex({ index: playingIndex, viewPosition: 0.2, animated: true });
    }
  }, [playingIndex]);

  if (!options) return null;
  const { translation: language, translateEvery, repeat } = options;

  const change = async (
    changes: Partial<Pick<AppSettings, 'translation' | 'translateEvery' | 'repeat'>>
  ) => {
    const next = { ...options, ...changes };
    setOptions(next);
    setSaved(isDownloaded(rows, next.translation));
    await storageService.saveSettings(changes);
    if (isThis) await quranPlayer.play(title, link, rows, next, Math.max(0, playingIndex));
  };

  const chip = (label: string, selected: boolean, onPress: () => void) => (
    <TouchableOpacity
      key={label}
      style={[
        styles.chip,
        { borderColor: theme.primary, backgroundColor: selected ? theme.primary : theme.card },
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.chipText, { color: selected ? '#FFFFFF' : theme.primary }]}>{label}</Text>
    </TouchableOpacity>
  );

  const download = async () => {
    setProgress('0%');
    const failed = await downloadRows(rows, language, (done, total) =>
      setProgress(`${Math.floor((done / total) * 100)}%`)
    );
    setProgress(null);
    setSaved(failed === 0);
    if (failed) Alert.alert('Download not finished', 'Check your internet and tap download again. It carries on from where it stopped.');
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title={title} subtitle={subtitle} back />

      <View style={styles.toolbar}>
        {LANGUAGES.map((l) => chip(l.label, language === l.value, () => change({ translation: l.value })))}
        <TouchableOpacity
          style={styles.download}
          onPress={download}
          disabled={saved || progress !== null}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Saved for offline' : 'Download for offline'}
        >
          {progress !== null && <ActivityIndicator size="small" color={theme.primary} />}
          {progress === null && (
            <Ionicons
              name={saved ? 'checkmark-done-circle' : 'cloud-download-outline'}
              size={26}
              color={saved ? theme.success : theme.primary}
            />
          )}
          {progress !== null && <Text style={{ color: theme.textSecondary }}>{progress}</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.optionsBar}
        contentContainerStyle={styles.options}
      >
        {language !== 'none' && (
          <>
            <Text style={[styles.optionLabel, { color: theme.textSecondary }]}>Translate after</Text>
            {EVERY.map((e) => chip(e.label, translateEvery === e.value, () => change({ translateEvery: e.value })))}
          </>
        )}
        <Text style={[styles.optionLabel, { color: theme.textSecondary }]}>Repeat Arabic</Text>
        {([1, 3, 5] as const).map((n) => chip(`${n}x`, repeat === n, () => change({ repeat: n })))}
      </ScrollView>

      {!isThis && (
        <TouchableOpacity
          style={[styles.playAll, { backgroundColor: theme.primary }]}
          onPress={() => quranPlayer.play(title, link, rows, options)}
          activeOpacity={0.8}
        >
          <Ionicons name="play" size={20} color="#FFFFFF" />
          <Text style={styles.playAllText}>
            {language === 'none' ? 'Play Arabic' : `Play Arabic, then ${language === 'ur' ? 'Urdu' : 'English'}`}
          </Text>
        </TouchableOpacity>
      )}

      <FlatList
        ref={list}
        data={rows}
        extraData={[playingIndex, language, theme]}
        keyExtractor={rowKey}
        contentContainerStyle={styles.list}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          list.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
          setTimeout(() => {
            list.current?.scrollToIndex({ index, viewPosition: 0.2, animated: true });
          }, 250);
        }}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            onPress={() => quranPlayer.play(title, link, rows, options, index)}
            activeOpacity={0.7}
            style={[
              styles.ayah,
              {
                backgroundColor: index === playingIndex ? theme.primary + '1F' : theme.card,
                borderColor: index === playingIndex ? theme.primary : theme.borderLight,
              },
            ]}
          >
            {(item.ayah === 0 || (item.ayah === 1 && [1, 9].includes(item.surah.n))) && (
              <Text style={[styles.surahName, { color: theme.primary }]}>
                {item.surah.n}. {item.surah.en} · {item.surah.name}
              </Text>
            )}
            <Text style={[styles.arabic, { color: theme.text }]}>
              {item.arabic}
              {item.ayah > 0 && ` ﴿${item.ayah.toLocaleString('ar-EG')}﴾`}
            </Text>
            {language === 'ur' && (
              <Text style={[styles.urdu, { color: theme.textSecondary }]}>{item.urdu}</Text>
            )}
            {language === 'en' && (
              <Text style={[styles.english, { color: theme.textSecondary }]}>{item.english}</Text>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  optionsBar: { flexGrow: 0, flexShrink: 0, marginTop: Spacing.sm },
  options: { alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  optionLabel: { fontSize: 14 },
  chipText: { fontSize: 14, fontWeight: '600' },
  download: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.xs,
  },
  playAll: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
  },
  playAllText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  ayah: { padding: Spacing.lg, borderRadius: BorderRadius.md, borderWidth: 1, marginBottom: Spacing.sm },
  surahName: { fontSize: 15, fontWeight: '700', textAlign: 'center', marginBottom: Spacing.sm },
  arabic: { fontSize: 26, lineHeight: 52, textAlign: 'right', writingDirection: 'rtl' },
  urdu: { fontSize: 18, lineHeight: 34, textAlign: 'right', writingDirection: 'rtl', marginTop: Spacing.sm },
  english: { fontSize: 16, lineHeight: 24, marginTop: Spacing.sm },
});
