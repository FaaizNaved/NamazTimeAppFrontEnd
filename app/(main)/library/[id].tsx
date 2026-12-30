import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '@/components/common/screen-header';
import { BorderRadius, Colors, Spacing } from '@/constants/theme';
import { useLanguage, useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { BISMILLAH, findLibraryItem } from '@/services/library';

export default function LibraryItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const { language } = useLanguage();
  const router = useRouter();
  const item = findLibraryItem(id);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(main)/library'));

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={item ? t(item.title[0], item.title[1]) : t('Surah & Dua', 'سورتیں اور دعائیں')}
        left={{ icon: 'arrow-back', label: t('Back', 'واپس'), onPress: goBack }}
      />
      <FlatList
        data={item?.verses ?? []}
        keyExtractor={(_verse, index) => String(index)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          item?.bismillah ? (
            <Text style={[styles.arabic, styles.bismillah, { color: theme.primary }]}>
              {BISMILLAH}
            </Text>
          ) : null
        }
        renderItem={({ item: verse }) => (
          <View style={[styles.verse, { borderBottomColor: theme.border }]}>
            {verse.number ? (
              <View style={[styles.number, { backgroundColor: theme.primary + '15' }]}>
                <Text style={[styles.numberText, { color: theme.primary }]}>{verse.number}</Text>
              </View>
            ) : null}
            <Text selectable style={[styles.arabic, { color: theme.text }]}>
              {verse.arabic}
            </Text>
            {language !== 'en' ? (
              <Text selectable style={[styles.urdu, { color: theme.text }]}>
                {verse.urdu}
              </Text>
            ) : null}
            {language !== 'ur' ? (
              <Text selectable style={[styles.english, { color: theme.textSecondary }]}>
                {verse.english}
              </Text>
            ) : null}
          </View>
        )}
        ListFooterComponent={
          item ? (
            <Text style={[styles.source, { color: theme.textMuted }]}>
              {t(item.source[0], item.source[1])}
            </Text>
          ) : null
        }
      />
      {item ? (
        <View style={[styles.bottom, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TouchableOpacity
            onPress={() => router.push({ pathname: '/(main)/duas/edit', params: { from: item.id } })}
            accessibilityRole="button"
            style={[styles.add, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="alarm-outline" size={20} color="#FFFFFF" />
            <Text style={styles.addText}>
              {t('Add to My Duas', 'میری دعاؤں میں شامل کریں')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: Spacing.lg },
  arabic: { fontSize: 27, lineHeight: 54, textAlign: 'center', writingDirection: 'rtl' },
  bismillah: { marginBottom: Spacing.md },
  verse: { paddingVertical: Spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth },
  number: {
    alignSelf: 'center',
    minWidth: 32,
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  numberText: { fontSize: 13, fontWeight: '700' },
  urdu: {
    fontSize: 18,
    lineHeight: 34,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: Spacing.sm,
  },
  english: { fontSize: 15, lineHeight: 23, textAlign: 'center', marginTop: Spacing.sm },
  source: { fontSize: 13, textAlign: 'center', padding: Spacing.lg },
  bottom: { padding: Spacing.lg, paddingBottom: Spacing.xxl, borderTopWidth: 1 },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 50,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  addText: { flexShrink: 1, textAlign: 'center', color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
