import React from 'react';
import { Alert, Image, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DEVELOPER } from '@/constants/developer';
import { BorderRadius, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';

// The brand's own dark look, the same in light and dark mode.
const CARD = {
  background: '#0C0B0A',
  border: '#2E2A25',
  button: '#23201C',
  accent: '#DE8E66',
  text: '#F3EFE8',
  muted: '#AAA196',
};

const DETAILS = [DEVELOPER.phoneLabel, DEVELOPER.email, DEVELOPER.websiteLabel, DEVELOPER.place];

export function DeveloperCard() {
  const t = useTranslate();

  const contact = (icon: keyof typeof Ionicons.glyphMap, label: string, url: string) => (
    <TouchableOpacity
      onPress={() =>
        Linking.openURL(url).catch(() =>
          Alert.alert(t('Could not open this', 'یہ نہیں کھل سکا'), url)
        )
      }
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.contact}
    >
      <View style={styles.contactIcon}>
        <Ionicons name={icon} size={22} color={CARD.accent} />
      </View>
      <Text style={styles.contactLabel}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.card}>
      <Image
        source={require('../../../assets/images/developer-logo.png')}
        accessibilityLabel={DEVELOPER.name}
        resizeMode="contain"
        style={styles.logo}
      />
      <Text style={styles.tagline}>{DEVELOPER.tagline}</Text>
      <Text style={styles.about}>{DEVELOPER.about}</Text>
      <View>
        {DETAILS.map((detail) => (
          <Text key={detail} selectable style={styles.detail}>
            {detail}
          </Text>
        ))}
      </View>
      <View style={styles.contacts}>
        {contact('call-outline', t('Call', 'کال'), `tel:${DEVELOPER.phone}`)}
        {contact('mail-outline', t('Email', 'ای میل'), `mailto:${DEVELOPER.email}`)}
        {contact('logo-whatsapp', 'WhatsApp', DEVELOPER.whatsapp)}
        {contact('logo-instagram', 'Instagram', DEVELOPER.instagram)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.lg,
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    backgroundColor: CARD.background,
    borderColor: CARD.border,
  },
  logo: { width: 200, height: 33 },
  tagline: { fontSize: 20, fontWeight: '700', color: CARD.text },
  about: { fontSize: 15, lineHeight: 22, color: CARD.muted },
  detail: { fontSize: 15, lineHeight: 25, color: CARD.text },
  contacts: { flexDirection: 'row' },
  contact: { flex: 1, alignItems: 'center', gap: Spacing.xs },
  contactIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: CARD.button,
  },
  contactLabel: { fontSize: 12, textAlign: 'center', color: CARD.muted },
});
