import React, { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { ScreenHeader } from '@/components/common/screen-header';
import { getQiblaBearing } from '@/services/prayer-times';
import { SavedLocation, storageService } from '@/services/storage-service';

const DIRECTIONS: [english: string, urdu: string][] = [
  ['north', 'شمال'], ['north-east', 'شمال مشرق'], ['east', 'مشرق'], ['south-east', 'جنوب مشرق'],
  ['south', 'جنوب'], ['south-west', 'جنوب مغرب'], ['west', 'مغرب'], ['north-west', 'شمال مغرب'],
];
const DIAL = 280;
const ALIGNED_DEGREES = 5;

export default function QiblaScreen() {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const [location, setLocation] = useState<SavedLocation | null>(null);
  const [heading, setHeading] = useState<{ degrees: number; accuracy: number } | null>(null);

  const [allowed, setAllowed] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      let subscription: Location.LocationSubscription | undefined;
      void storageService.getLocation().then((l) => active && setLocation(l));
      void (async () => {
        // Android gives no compass readings, and no error, without the location permission.
        const { granted } = await Location.requestForegroundPermissionsAsync();
        if (!active) return;
        setAllowed(granted);
        if (!granted) return;
        const s = await Location.watchHeadingAsync((h) => {
          // True north needs a GPS fix; magnetic north is within 3 degrees of it in India and the Gulf.
          setHeading({ degrees: h.trueHeading >= 0 ? h.trueHeading : h.magHeading, accuracy: h.accuracy });
        });
        if (active) subscription = s;
        else s.remove();
      })().catch(() => {});
      return () => {
        active = false;
        subscription?.remove();
      };
    }, [])
  );

  if (!location) return null;

  const bearing = getQiblaBearing(location);
  const turn = heading ? ((bearing - heading.degrees + 540) % 360) - 180 : 0;
  const aligned = heading !== null && Math.abs(turn) <= ALIGNED_DEGREES;
  const color = aligned ? theme.success : theme.primary;

  let instruction = t(
    'This phone has no working compass. Use the direction above with any compass.',
    'اس فون میں کمپاس کام نہیں کر رہا۔ اوپر دی گئی سمت کسی بھی کمپاس سے دیکھیں۔'
  );
  if (!allowed) instruction = t('Allow location so the compass can work.', 'کمپاس کے لیے لوکیشن کی اجازت دیں۔');
  else if (aligned) instruction = t('You are facing the Qibla.', 'آپ قبلہ رخ ہیں۔');
  else if (heading) {
    const degrees = Math.round(Math.abs(turn));
    instruction =
      turn > 0
        ? t(`Turn right ${degrees}°`, `دائیں مڑیں ${degrees}°`)
        : t(`Turn left ${degrees}°`, `بائیں مڑیں ${degrees}°`);
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader title={t('Qibla', 'قبلہ')} subtitle={location.city} />
      <View style={styles.body}>
        <Text style={[styles.bearing, { color: theme.text }]}>
          {Math.round(bearing)}° {t(...DIRECTIONS[Math.round(bearing / 45) % 8])}
        </Text>

        <View
          style={[
            styles.dial,
            {
              borderColor: color,
              backgroundColor: theme.card,
              transform: [{ rotate: `${-(heading?.degrees ?? 0)}deg` }],
            },
          ]}
        >
          {['N', 'E', 'S', 'W'].map((letter, i) => (
            <View key={letter} style={[styles.spoke, { transform: [{ rotate: `${i * 90}deg` }] }]}>
              <Text style={[styles.letter, { color: letter === 'N' ? theme.error : theme.textSecondary }]}>
                {letter}
              </Text>
            </View>
          ))}
          <View style={[styles.spoke, { transform: [{ rotate: `${bearing}deg` }] }]}>
            <View style={styles.needle}>
              <MaterialCommunityIcons name="cube" size={34} color={theme.accent} />
              <Ionicons name="caret-up" size={30} color={color} />
              <View style={[styles.needleLine, { backgroundColor: color }]} />
            </View>
          </View>
        </View>

        <Text style={[styles.instruction, { color }]} accessibilityLiveRegion="polite">
          {instruction}
        </Text>
        {!allowed && (
          <TouchableOpacity
            style={[styles.allow, { backgroundColor: theme.primary }]}
            onPress={() => Linking.openSettings()}
          >
            <Text style={styles.allowText}>{t('Open settings', 'سیٹنگز کھولیں')}</Text>
          </TouchableOpacity>
        )}
        {heading && (
          <Text style={[styles.hint, { color: theme.textSecondary }]}>
            {heading.accuracy < 2
              ? t('The compass is not accurate yet. Move the phone in a figure 8 a few times.', 'کمپاس ابھی درست نہیں۔ فون کو چند بار 8 کی شکل میں گھمائیں۔')
              : t('Hold the phone flat and away from metal and magnets.', 'فون کو سیدھا رکھیں اور دھات اور مقناطیس سے دور رکھیں۔')}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  bearing: { fontSize: 24, fontWeight: '700', marginBottom: Spacing.xl },
  dial: { width: DIAL, height: DIAL, borderRadius: DIAL / 2, borderWidth: 4 },
  spoke: { ...StyleSheet.absoluteFillObject, alignItems: 'center', paddingTop: Spacing.sm },
  letter: { fontSize: 18, fontWeight: '700' },
  needle: { alignItems: 'center', paddingTop: 22 },
  needleLine: { width: 5, height: 46, marginTop: -10, borderRadius: 3 },
  instruction: { fontSize: 20, fontWeight: '700', marginTop: Spacing.xl, textAlign: 'center' },
  allow: { marginTop: Spacing.lg, paddingVertical: 14, paddingHorizontal: Spacing.xl, borderRadius: 12 },
  allowText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  hint: { fontSize: 14, marginTop: Spacing.md, textAlign: 'center', lineHeight: 20 },
});
