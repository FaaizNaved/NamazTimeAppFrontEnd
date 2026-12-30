import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import { updateJournal, useJournal } from '@/services/journal';
import { dateKeyOf } from '@/services/prayer-times';

interface Dhikr {
  arabic: string;
  roman: string;
  meaning: string;
  count: number;
}

const SUBHANALLAH = { arabic: 'سُبْحَانَ اللَّهِ', roman: 'SubhanAllah', meaning: 'اللہ پاک ہے · Glory be to Allah' };
const ALHAMDULILLAH = { arabic: 'الْحَمْدُ لِلَّهِ', roman: 'Alhamdulillah', meaning: 'سب تعریف اللہ کے لیے ہے · All praise is for Allah' };
const ALLAHU_AKBAR = { arabic: 'اللَّهُ أَكْبَرُ', roman: 'Allahu Akbar', meaning: 'اللہ سب سے بڑا ہے · Allah is the Greatest' };

const SETS: { name: string; steps: Dhikr[] }[] = [
  {
    name: 'After namaz',
    steps: [
      { ...SUBHANALLAH, count: 33 },
      { ...ALHAMDULILLAH, count: 33 },
      { ...ALLAHU_AKBAR, count: 34 },
    ],
  },
  {
    name: 'Istighfar',
    steps: [{ arabic: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', roman: 'Astaghfirullaha wa atubu ilayh', meaning: 'میں اللہ سے بخشش مانگتا ہوں اور اس کی طرف توبہ کرتا ہوں · I ask Allah for forgiveness and turn to Him', count: 100 }],
  },
  {
    name: 'Durood',
    steps: [{ arabic: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', roman: "Allahumma salli wa sallim 'ala nabiyyina Muhammad", meaning: 'اے اللہ! ہمارے نبی محمد ﷺ پر درود و سلام بھیج · O Allah, send peace and blessings on our Prophet Muhammad', count: 100 }],
  },
  {
    name: 'SubhanAllahi wa bihamdihi',
    steps: [{ arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', roman: 'SubhanAllahi wa bihamdihi', meaning: 'اللہ پاک ہے اور اسی کی تعریف ہے · Glory and praise be to Allah', count: 100 }],
  },
  {
    name: 'Kalima',
    steps: [{ arabic: 'لَا إِلٰهَ إِلَّا اللَّهُ', roman: 'La ilaha illallah', meaning: 'اللہ کے سوا کوئی معبود نہیں · There is no god but Allah', count: 100 }],
  },
];

export default function TasbihScreen() {
  const theme = Colors[useAppColorScheme()];
  const { tasbih } = useJournal();
  const [set, setSet] = useState(SETS[0]);
  const [stepIndex, setStepIndex] = useState(0);
  const [count, setCount] = useState(0);
  const step = set.steps[stepIndex];
  const today = dateKeyOf(new Date());

  const restart = (next = set) => {
    setSet(next);
    setStepIndex(0);
    setCount(0);
  };

  const tap = () => {
    updateJournal((j) => ({
      tasbih: {
        day: today,
        today: (j.tasbih.day === today ? j.tasbih.today : 0) + 1,
        total: j.tasbih.total + 1,
      },
    }));
    if (count + 1 < step.count) {
      Vibration.vibrate(20);
      setCount(count + 1);
      return;
    }
    Vibration.vibrate(300); // felt without looking: this dhikr is complete
    setCount(0);
    setStepIndex((stepIndex + 1) % set.steps.length);
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Tasbih"
        subtitle={`Today ${tasbih.day === today ? tasbih.today : 0} · All time ${tasbih.total}`}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.setsBar}
        contentContainerStyle={styles.sets}
      >
        {SETS.map((s) => (
          <TouchableOpacity
            key={s.name}
            style={[
              styles.chip,
              { borderColor: theme.primary, backgroundColor: s === set ? theme.primary : theme.card },
            ]}
            onPress={() => restart(s)}
            accessibilityRole="button"
            accessibilityState={{ selected: s === set }}
          >
            <Text style={[styles.chipText, { color: s === set ? '#FFFFFF' : theme.primary }]}>{s.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Pressable style={styles.pad} onPress={tap} accessibilityRole="button" accessibilityLabel={`Count ${step.roman}`}>
        <Text style={[styles.arabic, { color: theme.text }]}>{step.arabic}</Text>
        <Text style={[styles.roman, { color: theme.text }]}>{step.roman}</Text>
        <Text style={[styles.meaning, { color: theme.textSecondary }]}>{step.meaning}</Text>
        <View style={[styles.circle, { borderColor: theme.primary, backgroundColor: theme.card }]}>
          <Text style={[styles.count, { color: theme.primary }]}>{count}</Text>
          <Text style={[styles.of, { color: theme.textSecondary }]}>of {step.count}</Text>
        </View>
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          Tap anywhere to count. A long buzz means it is complete.
        </Text>
      </Pressable>
      <TouchableOpacity style={styles.reset} onPress={() => restart()} accessibilityRole="button">
        <Text style={[styles.resetText, { color: theme.primary }]}>Start again</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  setsBar: { flexGrow: 0, flexShrink: 0, marginTop: Spacing.md },
  sets: { gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
  },
  chipText: { fontSize: 14, fontWeight: '700' },
  pad: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  arabic: { fontSize: 32, lineHeight: 62, textAlign: 'center' },
  roman: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
  meaning: { fontSize: 15, lineHeight: 26, textAlign: 'center', marginTop: Spacing.xs },
  circle: {
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.xl,
  },
  count: { fontSize: 72, fontWeight: '700', lineHeight: 84 },
  of: { fontSize: 16 },
  hint: { fontSize: 14, textAlign: 'center' },
  reset: { alignItems: 'center', justifyContent: 'center', minHeight: 48, marginBottom: Spacing.xl },
  resetText: { fontSize: 16, fontWeight: '700' },
});
