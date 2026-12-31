import React, { useState } from 'react';
import { FlatList, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '@/components/common/screen-header';
import { BorderRadius, Spacing } from '@/constants/theme';
import { useLanguage, useTranslate } from '@/contexts/language-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { DuaCard, useDuaVoice } from '@/components/namaz/dua-card';
import { DUA_GROUPS } from '@/data/duas';
import { NAMES } from '@/data/names';
import { AYAT, FAMOUS_DUAS, KALMAS, SURAHS } from '@/services/library';

const TABS = ['surahs', 'ayat', 'duas', 'kalmas', 'audio', 'names'] as const;
type Tab = (typeof TABS)[number];

const ITEMS = { surahs: SURAHS, ayat: AYAT, duas: FAMOUS_DUAS, kalmas: KALMAS };

export default function LibraryScreen() {
  const theme = useAppColors();
  const t = useTranslate();
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { language } = useLanguage();
  const { hush, listen } = useDuaVoice();
  const [tab, setTab] = useState<Tab>(TABS.find((value) => value === params.tab) ?? 'surahs');

  const tabButton = (value: Tab, label: string) => {
    const selected = tab === value;
    return (
      <TouchableOpacity
        onPress={() => {
          hush();
          setTab(value);
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        style={[
          styles.tab,
          {
            backgroundColor: selected ? theme.primary : theme.card,
            borderColor: selected ? theme.primary : theme.border,
          },
        ]}
      >
        <Text style={[styles.tabText, { color: selected ? '#FFFFFF' : theme.text }]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('Surah & Dua', 'سورتیں اور دعائیں')}
      />
      <View style={styles.tabs}>
        {tabButton('surahs', t('Surahs', 'سورتیں'))}
        {tabButton('ayat', t('Ayat', 'آیات'))}
        {tabButton('duas', t('Duas', 'دعائیں'))}
        {tabButton('kalmas', t('Kalmas', 'کلمے'))}
        {tabButton('audio', t('Listen', 'سنیں'))}
        {tabButton('names', t('99 Names', 'اسماء الحسنیٰ'))}
      </View>
      {tab === 'audio' && (
        <ScrollView contentContainerStyle={styles.list}>
          {DUA_GROUPS.map((group) => (
            <View key={group.title[0]}>
              <Text style={[styles.group, { color: theme.text }]}>{t(...group.title)}</Text>
              {group.duas.map((dua) => (
                <DuaCard key={dua.title[0]} dua={dua} onListen={listen} />
              ))}
            </View>
          ))}
        </ScrollView>
      )}
      {tab === 'names' && (
        <FlatList
          data={NAMES}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.list}
          renderItem={({ item: [arabic, roman, urdu, english], index }) => (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.borderLight }]}>
              <Text style={[styles.number, { color: theme.primary }]}>{index + 1}</Text>
              <View style={styles.nameText}>
                <Text style={[styles.roman, { color: theme.text }]}>{roman}</Text>
                {language !== 'ur' && <Text style={{ color: theme.textSecondary }}>{english}</Text>}
              </View>
              <View style={styles.nameArabic}>
                <Text style={[styles.arabic, { color: theme.text }]}>{arabic}</Text>
                {language !== 'en' && (
                  <Text style={[styles.urdu, { color: theme.textSecondary }]}>{urdu}</Text>
                )}
              </View>
            </View>
          )}
        />
      )}
      {tab !== 'audio' && tab !== 'names' && <FlatList
        key={tab}
        data={ITEMS[tab]}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => router.push({ pathname: '/(main)/library/[id]', params: { id: item.id } })}
            accessibilityRole="button"
            activeOpacity={0.7}
            style={[styles.card, { backgroundColor: theme.card, borderColor: theme.borderLight }]}
          >
            <Ionicons
              name={tab === 'duas' ? 'heart-outline' : 'book-outline'}
              size={22}
              color={theme.primary}
            />
            <Text style={[styles.title, { color: theme.text }]}>
              {t(item.title[0], item.title[1])}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </TouchableOpacity>
        )}
        ListFooterComponent={
          <View style={styles.sources}>
            <Text style={[styles.source, { color: theme.textSecondary }]}>
              {t('Quran text', 'قرآن کا متن')}: Tanzil Project
            </Text>
            <Text
              accessibilityRole="link"
              onPress={() => Linking.openURL('https://tanzil.net').catch(() => {})}
              style={[styles.source, styles.link, { color: theme.primary }]}
            >
              tanzil.net
            </Text>
            <Text style={[styles.source, { color: theme.textSecondary }]}>
              {t('Quran meaning', 'قرآن کا ترجمہ')}: Fateh Muhammad Jalandhry, Pickthall
            </Text>
            <Text style={[styles.source, { color: theme.textSecondary }]}>
              {t('Daily duas', 'روزمرہ دعائیں')}: Hisnul Muslim
            </Text>
          </View>
        }
      />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, padding: Spacing.lg, paddingBottom: 0 },
  tab: {
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  tabText: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 60,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
  },
  title: { flex: 1, fontSize: 16, lineHeight: 26, fontWeight: '600' },
  group: { fontSize: 18, fontWeight: '700', marginBottom: Spacing.md },
  number: { width: 28, fontSize: 16, fontWeight: '700' },
  nameText: { flex: 1 },
  roman: { fontSize: 16, fontWeight: '700' },
  nameArabic: { alignItems: 'flex-end', maxWidth: '50%' },
  arabic: { fontSize: 24, lineHeight: 42 },
  urdu: { fontSize: 15, lineHeight: 28, textAlign: 'right' },
  sources: { alignItems: 'center', gap: Spacing.xs, marginTop: Spacing.lg },
  source: { fontSize: 12, textAlign: 'center' },
  link: { padding: Spacing.sm, fontWeight: '600' },
});
