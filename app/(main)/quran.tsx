import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import { useJournal } from '@/services/journal';
import { getParaStarts, PARA_NAMES, searchSurahs } from '@/services/quran';

type Tab = 'para' | 'surah';

export default function QuranScreen() {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('para');
  const [query, setQuery] = useState('');

  const { lastHeard } = useJournal();

  const items =
    tab === 'surah' || query.trim()
      ? searchSurahs(query).map((s) => ({
          key: `surah=${s.n}`,
          n: s.n,
          title: s.en,
          detail: t(`${s.meaning}, ${s.ayahs.length} ayahs`, `${s.ayahs.length} آیات`),
          arabic: s.name,
        }))
      : PARA_NAMES.map((name, i) => {
          const first = getParaStarts()[i];
          return {
            key: `para=${i + 1}`,
            n: i + 1,
            title: name,
            detail: t(
              `Starts at ${first.surah.en}, ayah ${first.ayah}`,
              `${first.surah.name}، آیت ${first.ayah} سے`
            ),
            arabic: `پارہ ${i + 1}`,
          };
        });

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title={t('Quran', 'قرآن')} subtitle={t('With translation', 'ترجمے کے ساتھ')} />
      <TextInput
        style={[
          styles.search,
          { color: theme.text, backgroundColor: theme.card, borderColor: theme.border },
        ]}
        placeholder={t('Search: Yaseen, 36', 'سورت تلاش کریں')}
        placeholderTextColor={theme.textMuted}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      {!query.trim() && (
        <View style={styles.tabs}>
          {(['para', 'surah'] as Tab[]).map((value) => (
            <TouchableOpacity
              key={value}
              style={[
                styles.tab,
                { borderColor: theme.primary, backgroundColor: tab === value ? theme.primary : theme.card },
              ]}
              onPress={() => setTab(value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === value }}
            >
              <Text style={[styles.tabText, { color: tab === value ? '#FFFFFF' : theme.primary }]}>
                {value === 'para' ? t('30 Paras', '30 پارے') : t('114 Surahs', '114 سورتیں')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          lastHeard && !query.trim() ? (
            <TouchableOpacity
              style={[styles.row, { backgroundColor: theme.primary, borderColor: theme.primary }]}
              onPress={() => router.push(`/(main)/read?${lastHeard.href}&autoplay=1` as '/(main)/read')}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Ionicons name="play-circle" size={34} color="#FFFFFF" />
              <View style={[styles.rowText, styles.resume]}>
                <Text style={[styles.title, { color: '#FFFFFF' }]}>
                  {t('Continue listening', 'سننا جاری رکھیں')}
                </Text>
                <Text style={[styles.detail, { color: '#FFFFFF' }]}>{lastHeard.label}</Text>
              </View>
            </TouchableOpacity>
          ) : null
        }
        ListEmptyComponent={
          <Text style={[styles.empty, { color: theme.textSecondary }]}>
            {t('No surah found. Try its number or a shorter spelling.', 'کوئی سورت نہیں ملی۔ اس کا نمبر یا چھوٹے ہجے لکھیں۔')}
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.row, { backgroundColor: theme.card, borderColor: theme.borderLight }]}
            onPress={() => router.push(`/(main)/read?${item.key}` as '/(main)/read')}
            activeOpacity={0.7}
          >
            <Text style={[styles.number, { color: theme.primary }]}>{item.n}</Text>
            <View style={styles.rowText}>
              <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>
              <Text style={[styles.detail, { color: theme.textSecondary }]}>{item.detail}</Text>
            </View>
            <Text style={[styles.arabic, { color: theme.text }]}>{item.arabic}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  search: {
    margin: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    fontSize: 16,
  },
  tabs: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
  },
  tabText: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  empty: { textAlign: 'center', fontSize: 15, marginTop: Spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  number: { width: 40, fontSize: 17, fontWeight: '700' },
  rowText: { flex: 1, marginRight: Spacing.sm },
  resume: { marginLeft: Spacing.md },
  title: { fontSize: 16, fontWeight: '600' },
  detail: { fontSize: 13, marginTop: 2 },
  arabic: { fontSize: 18 },
});
