import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import { DuaCard, useDuaVoice } from '@/components/namaz/dua-card';
import { PostureFigure } from '@/components/namaz/posture-figure';
import { NAMAZ_STEPS, RAKATS, SHORT_SURAHS, WUDU_STEPS } from '@/data/namaz';
import { getSurahs } from '@/services/quran';

const TABS = ['Wudu', 'Namaz', 'Rakats', 'Short surahs'] as const;

export default function LearnScreen() {
  const theme = Colors[useAppColorScheme()];
  const router = useRouter();
  const { hush, listen } = useDuaVoice();
  const scroll = useRef<ScrollView>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Namaz');
  const [stepIndex, setStepIndex] = useState(0);
  const step = NAMAZ_STEPS[stepIndex];

  const goTo = (index: number) => {
    hush();
    setStepIndex(index);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const openSurah = (n: number) => {
    hush();
    router.push(`/(main)/read?surah=${n}` as '/(main)/read');
  };

  const card = [styles.card, { backgroundColor: theme.card, borderColor: theme.borderLight }];

  const surahRow = (n: number) => {
    const surah = getSurahs()[n - 1];
    return (
      <TouchableOpacity key={n} style={[...card, styles.surahRow]} onPress={() => openSurah(n)} activeOpacity={0.7}>
        <Ionicons name="play-circle" size={34} color={theme.primary} />
        <View style={styles.flex}>
          <Text style={[styles.duaTitle, { color: theme.text }]}>Surah {surah.en}</Text>
          <Text style={{ color: theme.textSecondary }}>
            {surah.ayahs.length} ayahs · Arabic, Urdu and English
          </Text>
        </View>
        <Text style={[styles.surahArabic, { color: theme.text }]}>{surah.name}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Learn Namaz" subtitle="Step by step, Hanafi method" />
      <View style={styles.tabs}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, { borderBottomColor: tab === t ? theme.primary : 'transparent' }]}
            onPress={() => {
              hush();
              setTab(t);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t }}
          >
            <Text style={[styles.tabText, { color: tab === t ? theme.primary : theme.textSecondary }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        {tab === 'Wudu' &&
          WUDU_STEPS.map((w, i) => (
            <View key={w.english} style={card}>
              <Text style={[styles.duaTitle, { color: theme.primary }]}>
                {i + 1}
                {w.fard ? ' · Fard' : ''}
              </Text>
              <Text style={[styles.body, { color: theme.text }]}>{w.english}</Text>
              <Text style={[styles.urdu, { color: theme.textSecondary }]}>{w.urdu}</Text>
            </View>
          ))}

        {tab === 'Rakats' &&
          RAKATS.map((r) => (
            <View key={r.name} style={card}>
              <Text style={[styles.duaTitle, { color: theme.primary }]}>{r.name}</Text>
              <Text style={[styles.body, { color: theme.text }]}>{r.parts}</Text>
            </View>
          ))}

        {tab === 'Short surahs' && SHORT_SURAHS.map(surahRow)}

        {tab === 'Namaz' && (
          <>
            <View style={styles.figure}>
              <PostureFigure posture={step.posture} color={theme.primary} />
            </View>
            <Text style={[styles.stepCount, { color: theme.textSecondary }]}>
              Step {stepIndex + 1} of {NAMAZ_STEPS.length}
            </Text>
            <Text style={[styles.stepTitle, { color: theme.text }]}>{step.title}</Text>
            <Text style={[styles.body, { color: theme.text }]}>{step.english}</Text>
            <Text style={[styles.urdu, styles.stepUrdu, { color: theme.text }]}>{step.urdu}</Text>
            {step.duas?.map((dua) => <DuaCard key={dua.title} dua={dua} onListen={listen} />)}
            {step.surah && surahRow(step.surah)}
          </>
        )}
      </ScrollView>

      {tab === 'Namaz' && (
        <View style={[styles.nav, { borderTopColor: theme.border, backgroundColor: theme.card }]}>
          <TouchableOpacity
            style={[styles.navButton, { borderColor: theme.primary, opacity: stepIndex ? 1 : 0.4 }]}
            disabled={!stepIndex}
            onPress={() => goTo(stepIndex - 1)}
          >
            <Text style={[styles.navText, { color: theme.primary }]}>Previous</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.navButton, { borderColor: theme.primary, backgroundColor: theme.primary }]}
            onPress={() => goTo((stepIndex + 1) % NAMAZ_STEPS.length)}
          >
            <Text style={[styles.navText, { color: '#FFFFFF' }]}>
              {stepIndex === NAMAZ_STEPS.length - 1 ? 'Start again' : 'Next step'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  tabs: { flexDirection: 'row', paddingHorizontal: Spacing.sm, paddingTop: Spacing.sm },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48, borderBottomWidth: 3 },
  tabText: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  figure: { alignItems: 'center', marginBottom: Spacing.md },
  stepCount: { fontSize: 14, textAlign: 'center' },
  stepTitle: { fontSize: 24, fontWeight: '700', textAlign: 'center', marginVertical: Spacing.sm },
  stepUrdu: { marginBottom: Spacing.lg },
  card: { padding: Spacing.lg, borderRadius: BorderRadius.md, borderWidth: 1, marginBottom: Spacing.md },
  surahRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  surahArabic: { fontSize: 18 },
  duaTitle: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  urdu: { fontSize: 18, lineHeight: 34, textAlign: 'right', writingDirection: 'rtl', marginTop: Spacing.sm },
  body: { fontSize: 16, lineHeight: 24, marginTop: Spacing.xs },
  nav: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  navButton: { flex: 1, alignItems: 'center', paddingVertical: 14, borderWidth: 1.5, borderRadius: BorderRadius.md },
  navText: { fontSize: 16, fontWeight: '700' },
});
