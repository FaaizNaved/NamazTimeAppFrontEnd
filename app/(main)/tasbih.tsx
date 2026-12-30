import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';
import { Colors, Spacing, BorderRadius } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import { updateJournal, useJournal } from '@/services/journal';
import { dateKeyOf } from '@/services/prayer-times';

interface Dhikr {
  arabic: string;
  roman: string;
  meaning: [english: string, urdu: string];
  count: number;
}

const SUBHANALLAH: Omit<Dhikr, 'count'> = { arabic: 'سُبْحَانَ اللَّهِ', roman: 'SubhanAllah', meaning: ['Glory be to Allah', 'اللہ پاک ہے'] };
const ALHAMDULILLAH: Omit<Dhikr, 'count'> = { arabic: 'الْحَمْدُ لِلَّهِ', roman: 'Alhamdulillah', meaning: ['All praise is for Allah', 'سب تعریف اللہ کے لیے ہے'] };
const ALLAHU_AKBAR: Omit<Dhikr, 'count'> = { arabic: 'اللَّهُ أَكْبَرُ', roman: 'Allahu Akbar', meaning: ['Allah is the Greatest', 'اللہ سب سے بڑا ہے'] };

const SETS: { name: [english: string, urdu: string]; steps: Dhikr[] }[] = [
  {
    name: ['After namaz', 'نماز کے بعد'],
    steps: [
      { ...SUBHANALLAH, count: 33 },
      { ...ALHAMDULILLAH, count: 33 },
      { ...ALLAHU_AKBAR, count: 34 },
    ],
  },
  {
    name: ['Istighfar', 'استغفار'],
    steps: [{ arabic: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', roman: 'Astaghfirullaha wa atubu ilayh', meaning: ['I ask Allah for forgiveness and turn to Him', 'میں اللہ سے بخشش مانگتا ہوں اور اس کی طرف توبہ کرتا ہوں'], count: 100 }],
  },
  {
    name: ['Durood', 'درود'],
    steps: [{ arabic: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', roman: "Allahumma salli wa sallim 'ala nabiyyina Muhammad", meaning: ['O Allah, send peace and blessings on our Prophet Muhammad', 'اے اللہ! ہمارے نبی محمد ﷺ پر درود و سلام بھیج'], count: 100 }],
  },
  {
    name: ['SubhanAllahi wa bihamdihi', 'سبحان اللہ وبحمدہ'],
    steps: [{ arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', roman: 'SubhanAllahi wa bihamdihi', meaning: ['Glory and praise be to Allah', 'اللہ پاک ہے اور اسی کی تعریف ہے'], count: 100 }],
  },
  {
    name: ['Kalima', 'کلمہ'],
    steps: [{ arabic: 'لَا إِلٰهَ إِلَّا اللَّهُ', roman: 'La ilaha illallah', meaning: ['There is no god but Allah', 'اللہ کے سوا کوئی معبود نہیں'], count: 100 }],
  },
];

export default function TasbihScreen() {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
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
        title={t('Tasbih', 'تسبیح')}
        subtitle={`${t('Today', 'آج')} ${tasbih.day === today ? tasbih.today : 0}   ${t('All time', 'کل')} ${tasbih.total}`}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.setsBar}
        contentContainerStyle={styles.sets}
      >
        {SETS.map((s) => (
          <TouchableOpacity
            key={s.name[0]}
            style={[
              styles.chip,
              { borderColor: theme.primary, backgroundColor: s === set ? theme.primary : theme.card },
            ]}
            onPress={() => restart(s)}
            accessibilityRole="button"
            accessibilityState={{ selected: s === set }}
          >
            <Text style={[styles.chipText, { color: s === set ? '#FFFFFF' : theme.primary }]}>{t(...s.name)}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Pressable style={styles.pad} onPress={tap} accessibilityRole="button" accessibilityLabel={`${t('Count', 'گنیں')} ${step.roman}`}>
        <Text style={[styles.arabic, { color: theme.text }]}>{step.arabic}</Text>
        <Text style={[styles.roman, { color: theme.text }]}>{step.roman}</Text>
        <Text style={[styles.meaning, { color: theme.textSecondary }]}>{t(...step.meaning)}</Text>
        <View style={[styles.circle, { borderColor: theme.primary, backgroundColor: theme.card }]}>
          <Text style={[styles.count, { color: theme.primary }]}>{count}</Text>
          <Text style={[styles.of, { color: theme.textSecondary }]}>/ {step.count}</Text>
        </View>
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          {t('Tap anywhere to count. A long buzz means it is complete.', 'گننے کے لیے کہیں بھی دبائیں۔ لمبی تھرتھراہٹ کا مطلب ہے مکمل۔')}
        </Text>
      </Pressable>
      <TouchableOpacity style={styles.reset} onPress={() => restart()} accessibilityRole="button">
        <Text style={[styles.resetText, { color: theme.primary }]}>{t('Start again', 'دوبارہ شروع')}</Text>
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
