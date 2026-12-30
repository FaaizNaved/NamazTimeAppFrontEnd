import React, { useState } from 'react';
import { Alert, Linking, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { DeveloperCard } from '@/components/about/developer-card';
import { useDrawer } from '@/components/common/drawer-context';
import { ScreenHeader } from '@/components/common/screen-header';
import { DEVELOPER, DEVELOPER_VCARD } from '@/constants/developer';
import { BorderRadius, Colors, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';

/** Everything here is stored in the app, so it opens without internet. */
export default function AboutScreen() {
  const theme = Colors[useAppColorScheme()];
  const t = useTranslate();
  const { toggleDrawer } = useDrawer();
  const [qr, setQr] = useState<'contact' | 'card'>('contact');

  const qrChoice = (value: typeof qr, label: string) => {
    const selected = qr === value;
    return (
      <TouchableOpacity
        onPress={() => setQr(value)}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        style={[
          styles.button,
          {
            backgroundColor: selected ? theme.primary : theme.card,
            borderColor: selected ? theme.primary : theme.border,
          },
        ]}
      >
        <Text style={[styles.buttonText, { color: selected ? '#FFFFFF' : theme.text }]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  const action = (icon: keyof typeof Ionicons.glyphMap, label: string, onPress: () => void) => (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.button, { backgroundColor: theme.card, borderColor: theme.border }]}
    >
      <Ionicons name={icon} size={18} color={theme.primary} />
      <Text style={[styles.buttonText, { color: theme.text }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('About Us', 'ہمارے بارے میں')}
        left={{ icon: 'menu', label: t('Menu', 'مینو'), onPress: toggleDrawer }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.intro, { color: theme.text }]}>
          {t(
            'Namaz Time shows your prayer times, reminds you, and keeps your favourite duas with you.',
            'نماز ٹائم آپ کو نماز کے اوقات بتاتا ہے، یاد دلاتا ہے، اور آپ کی پسندیدہ دعائیں محفوظ رکھتا ہے۔'
          )}
        </Text>

        <Text style={[styles.heading, { color: theme.textSecondary }]}>
          {t('MADE BY', 'بنانے والے')}
        </Text>
        <DeveloperCard />

        <View style={styles.row}>
          {action('share-social-outline', t('Share', 'شیئر کریں'), () => {
            Share.share({
              message: `${DEVELOPER.name}. ${DEVELOPER.tagline}\n${DEVELOPER.cardUrl}`,
            }).catch(() => {});
          })}
          {action('open-outline', t('Open online', 'آن لائن کھولیں'), () => {
            Linking.openURL(DEVELOPER.cardUrl).catch(() =>
              Alert.alert(t('Could not open this', 'یہ نہیں کھل سکا'), DEVELOPER.cardUrl)
            );
          })}
        </View>

        <Text style={[styles.heading, { color: theme.textSecondary }]}>
          {t('SCAN WITH ANOTHER PHONE', 'دوسرے فون سے اسکین کریں')}
        </Text>
        <View style={styles.row}>
          {qrChoice('contact', t('Save contact', 'رابطہ محفوظ کریں'))}
          {qrChoice('card', t('Open card', 'کارڈ کھولیں'))}
        </View>
        <View style={styles.qr}>
          <QRCode value={qr === 'contact' ? DEVELOPER_VCARD : DEVELOPER.cardUrl} size={210} />
        </View>
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          {qr === 'contact'
            ? t(
                'Scan to save the contact. Neither phone needs internet.',
                'رابطہ محفوظ کرنے کے لیے اسکین کریں۔ کسی فون کو انٹرنیٹ کی ضرورت نہیں۔'
              )
            : t(
                'Scan to open the full card. Needs internet.',
                'پورا کارڈ کھولنے کے لیے اسکین کریں۔ انٹرنیٹ ضروری ہے۔'
              )}
        </Text>

        <Text style={[styles.heading, { color: theme.textSecondary }]}>
          {t('OUR PRODUCTS', 'ہماری مصنوعات')}
        </Text>
        {DEVELOPER.products.map((product) => (
          <View key={product.name} style={styles.product}>
            <Text style={[styles.productName, { color: theme.text }]}>{product.name}</Text>
            <Text style={{ color: theme.textSecondary }}>{product.line}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxxl },
  intro: { fontSize: 16, lineHeight: 26, textAlign: 'center' },
  heading: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  row: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 48,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  buttonText: { flexShrink: 1, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  // Always white behind the code, so phones can scan it in dark mode too.
  qr: {
    alignSelf: 'center',
    padding: Spacing.lg,
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.lg,
    backgroundColor: '#FFFFFF',
  },
  hint: { fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: Spacing.md },
  product: { marginBottom: Spacing.md },
  productName: { fontSize: 16, fontWeight: '600' },
});
