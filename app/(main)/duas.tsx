import React, { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import { DuaCard, useDuaVoice } from '@/components/namaz/dua-card';
import { DUA_GROUPS } from '@/data/duas';
import { NAMES } from '@/data/names';

const NAMES_TAB = '99 Names of Allah';
const TABS = [...DUA_GROUPS.map((g) => g.title), NAMES_TAB];

export default function DuasScreen() {
  const theme = Colors[useAppColorScheme()];
  const { hush, listen } = useDuaVoice();
  const [tab, setTab] = useState(TABS[0]);
  const group = DUA_GROUPS.find((g) => g.title === tab);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Duas and Names" subtitle="Arabic, Urdu and English" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsBar}
        contentContainerStyle={styles.tabs}
      >
        {TABS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.tab,
              { borderColor: theme.primary, backgroundColor: tab === t ? theme.primary : theme.card },
            ]}
            onPress={() => {
              hush();
              setTab(t);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t }}
          >
            <Text style={[styles.tabText, { color: tab === t ? '#FFFFFF' : theme.primary }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {group ? (
        <ScrollView key={tab} contentContainerStyle={styles.content}>
          {group.duas.map((dua) => (
            <DuaCard key={dua.title} dua={dua} onListen={listen} />
          ))}
        </ScrollView>
      ) : (
        <FlatList
          data={NAMES}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.content}
          renderItem={({ item: [arabic, roman, urdu, english], index }) => (
            <View style={[styles.name, { backgroundColor: theme.card, borderColor: theme.borderLight }]}>
              <Text style={[styles.number, { color: theme.primary }]}>{index + 1}</Text>
              <View style={styles.flex}>
                <Text style={[styles.roman, { color: theme.text }]}>{roman}</Text>
                <Text style={[styles.english, { color: theme.textSecondary }]}>{english}</Text>
              </View>
              <View style={styles.right}>
                <Text style={[styles.arabic, { color: theme.text }]}>{arabic}</Text>
                <Text style={[styles.urdu, { color: theme.textSecondary }]}>{urdu}</Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  tabsBar: { flexGrow: 0, flexShrink: 0, marginTop: Spacing.md },
  tabs: { gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  tab: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
  },
  tabText: { fontSize: 14, fontWeight: '700' },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  number: { width: 32, fontSize: 16, fontWeight: '700' },
  roman: { fontSize: 16, fontWeight: '700' },
  english: { fontSize: 14, marginTop: 2 },
  right: { alignItems: 'flex-end', maxWidth: '50%' },
  arabic: { fontSize: 24, lineHeight: 42 },
  urdu: { fontSize: 15, lineHeight: 28, textAlign: 'right' },
});
