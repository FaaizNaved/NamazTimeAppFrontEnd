import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
  Linking,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { DropdownPicker } from '@/components/common/dropdown-picker';
import {
  buildLocation,
  COUNTRIES,
  detectLocation,
  findByPincode,
} from '@/services/location-service';
import { storageService } from '@/services/storage-service';

export default function LocationSetupScreen() {
  const router = useRouter();
  const colorScheme = useAppColorScheme();
  const theme = Colors[colorScheme];

  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [pin, setPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  const states = COUNTRIES.find((c) => c.name === selectedCountry)?.states ?? [];
  const cities = states.find((s) => s.name === selectedState)?.cities ?? [];

  const chooseCountry = (country: string) => {
    setSelectedCountry(country);
    setSelectedState('');
    setSelectedCity('');
    setPin('');
  };

  const chooseState = (state: string) => {
    setSelectedState(state);
    setSelectedCity('');
  };

  const enterPin = (value: string) => {
    const digits = value.replace(/\D/g, '');
    setPin(digits);
    if (digits.length < 6) return;
    const found = findByPincode(digits);
    if (found) {
      setSelectedState(found.state);
      setSelectedCity(found.city);
    } else {
      Alert.alert('PIN code not found', 'Please choose your state and city from the lists.');
    }
  };

  const handleUseGps = async () => {
    setLocating(true);
    const result = await detectLocation();
    setLocating(false);
    if (result === 'ok') {
      router.replace('/(main)/home');
    } else if (result === 'denied') {
      Alert.alert(
        'Location is off for this app',
        'Allow it in your phone settings, or choose your city below.',
        [{ text: 'Choose city' }, { text: 'Open settings', onPress: () => Linking.openSettings() }]
      );
    } else {
      Alert.alert('Could not find you', 'Turn on GPS and try again, or choose your city below.');
    }
  };

  const handleContinue = async () => {
    const location = buildLocation(selectedCountry, selectedState, selectedCity);
    if (!location) return;
    try {
      setSaving(true);
      await storageService.saveLocation(location);
      router.replace('/(main)/home');
    } catch {
      Alert.alert('Error', 'Failed to save location.');
    } finally {
      setSaving(false);
    }
  };

  const isComplete = selectedCountry && selectedState && selectedCity;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header with icon */}
        <View style={styles.headerSection}>
          <View
            style={[
              styles.iconWrapper,
              {
                backgroundColor: theme.primary + '12',
                borderColor: theme.accent + '50',
                borderWidth: 2,
                ...Shadows.lg,
              },
            ]}
          >
            <MaterialCommunityIcons name="mosque" size={56} color={theme.primary} />
          </View>
          <Text style={[styles.welcomeTitle, { color: theme.text }]}>
            Assalamu Alaikum
          </Text>
          <Text style={[styles.welcomeSubtitle, { color: theme.textSecondary }]}>
            Select your location to get accurate prayer times
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.gpsButton, { borderColor: theme.primary, backgroundColor: theme.card }]}
          onPress={handleUseGps}
          disabled={locating}
          activeOpacity={0.8}
        >
          {locating ? (
            <ActivityIndicator color={theme.primary} size="small" />
          ) : (
            <Ionicons name="locate" size={20} color={theme.primary} />
          )}
          <Text style={[styles.gpsText, { color: theme.primary }]}>
            {locating ? 'Finding your location...' : 'Use my current location'}
          </Text>
        </TouchableOpacity>
        <Text style={[styles.orText, { color: theme.textSecondary }]}>or choose your city</Text>

        {/* Dropdowns */}
        <View style={styles.formSection}>
          <DropdownPicker
            label="Country"
            placeholder="Select your country"
            items={COUNTRIES.map((c) => c.name)}
            selectedValue={selectedCountry}
            onSelect={chooseCountry}
          />

          {selectedCountry === 'India' && (
            <TextInput
              style={[
                styles.pinInput,
                { color: theme.text, backgroundColor: theme.card, borderColor: theme.border },
              ]}
              placeholder="PIN code (optional, fills state and city)"
              placeholderTextColor={theme.textMuted}
              keyboardType="number-pad"
              maxLength={6}
              value={pin}
              onChangeText={enterPin}
            />
          )}

          <DropdownPicker
            label="State"
            placeholder="Select your state"
            items={states.map((s) => s.name)}
            selectedValue={selectedState}
            onSelect={chooseState}
            disabled={!selectedCountry}
          />

          <DropdownPicker
            label="City"
            placeholder="Select your city"
            items={cities.map((c) => c[0])}
            selectedValue={selectedCity}
            onSelect={setSelectedCity}
            disabled={!selectedState}
          />
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            {
              backgroundColor: isComplete ? theme.primary : theme.border,
              ...Shadows.md,
            },
          ]}
          onPress={handleContinue}
          disabled={!isComplete || saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons
                name="star"
                size={18}
                color={isComplete ? theme.accent : theme.textMuted}
              />
              <Text
                style={[
                  styles.continueText,
                  { color: isComplete ? '#FFFFFF' : theme.textMuted },
                ]}
              >
                Continue
              </Text>
              <Ionicons
                name="arrow-forward"
                size={20}
                color={isComplete ? '#FFFFFF' : theme.textMuted}
              />
            </>
          )}
        </TouchableOpacity>

        {/* Decorative bottom */}
        <View style={styles.decorativeRow}>
          <View style={[styles.decorativeLine, { backgroundColor: theme.accent + '40' }]} />
          <Ionicons name="moon" size={16} color={theme.accent} />
          <View style={[styles.decorativeLine, { backgroundColor: theme.accent + '40' }]} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: 80,
    paddingBottom: Spacing.xxxl,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: Spacing.xxxl,
  },
  iconWrapper: {
    width: 110,
    height: 110,
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  welcomeSubtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.lg,
  },
  gpsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
  },
  gpsText: { fontSize: 16, fontWeight: '700' },
  orText: { fontSize: 14, textAlign: 'center', marginVertical: Spacing.lg },
  pinInput: {
    borderWidth: 1.5,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    fontSize: 16,
    marginBottom: Spacing.lg,
  },
  formSection: {
    marginBottom: Spacing.xl,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
    marginBottom: Spacing.xxxl,
  },
  continueText: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  decorativeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  decorativeLine: {
    height: 1,
    width: 60,
  },
});
