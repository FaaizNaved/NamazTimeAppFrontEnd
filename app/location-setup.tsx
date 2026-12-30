import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { DropdownPicker } from '@/components/common/dropdown-picker';
import { locationApi } from '@/api/location-api';
import { storageService } from '@/services/storage-service';

export default function LocationSetupScreen() {
  const router = useRouter();
  const t = useTranslate();
  const colorScheme = useAppColorScheme();
  const theme = Colors[colorScheme];

  const [countries, setCountries] = useState<string[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');

  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load countries on mount
  useEffect(() => {
    loadCountries();
    // Only when the choice changes, not when the language does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load states when country changes
  useEffect(() => {
    if (selectedCountry) {
      loadStates();
      setSelectedState('');
      setSelectedCity('');
    }
    // Only when the choice changes, not when the language does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCountry]);

  // Load cities when state changes
  useEffect(() => {
    if (selectedState) {
      loadCities();
      setSelectedCity('');
    }
    // Only when the choice changes, not when the language does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedState]);

  const loadCountries = async () => {
    try {
      setLoadingCountries(true);
      const data = await locationApi.getCountries();
      setCountries(data);
    } catch {
      Alert.alert(t('Error', 'خرابی'), t(
          'Failed to load countries. Please check your connection.',
          'ممالک لوڈ نہیں ہو سکے۔ اپنا انٹرنیٹ چیک کریں۔'
        ));
    } finally {
      setLoadingCountries(false);
    }
  };

  const loadStates = async () => {
    try {
      setLoadingStates(true);
      const data = await locationApi.getStates();
      setStates(data);
    } catch {
      Alert.alert(t('Error', 'خرابی'), t('Failed to load states.', 'صوبے لوڈ نہیں ہو سکے۔'));
    } finally {
      setLoadingStates(false);
    }
  };

  const loadCities = async () => {
    try {
      setLoadingCities(true);
      const data = await locationApi.getCities();
      setCities(data);
    } catch {
      Alert.alert(t('Error', 'خرابی'), t('Failed to load cities.', 'شہر لوڈ نہیں ہو سکے۔'));
    } finally {
      setLoadingCities(false);
    }
  };

  const handleContinue = async () => {
    if (!selectedCountry || !selectedState || !selectedCity) {
      Alert.alert(
        t('Incomplete', 'نامکمل'),
        t('Please select your country, state, and city.', 'اپنا ملک، صوبہ اور شہر چنیں۔')
      );
      return;
    }

    try {
      setSaving(true);
      const resolved = await locationApi.resolveLocation(
        selectedCountry,
        selectedState,
        selectedCity
      );
      await storageService.saveLocation({
        country: selectedCountry,
        state: selectedState,
        city: selectedCity,
        locationCode: resolved?.code,
      });
      router.replace('/(main)/home');
    } catch {
      Alert.alert(t('Error', 'خرابی'), t('Failed to save location.', 'مقام محفوظ نہیں ہو سکا۔'));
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
            {t('Assalamu Alaikum', 'السلام علیکم')}
          </Text>
          <Text style={[styles.welcomeSubtitle, { color: theme.textSecondary }]}>
            {t(
              'Select your location to get accurate prayer times.',
              'نماز کے درست اوقات کے لیے اپنا مقام چنیں۔'
            )}
          </Text>
        </View>

        {/* Dropdowns */}
        <View style={styles.formSection}>
          <DropdownPicker
            label={t('Country', 'ملک')}
            placeholder={t('Select your country', 'اپنا ملک چنیں')}
            items={countries}
            selectedValue={selectedCountry}
            onSelect={setSelectedCountry}
            loading={loadingCountries}
          />

          <DropdownPicker
            label={t('State', 'صوبہ')}
            placeholder={t('Select your state', 'اپنا صوبہ چنیں')}
            items={states}
            selectedValue={selectedState}
            onSelect={setSelectedState}
            disabled={!selectedCountry}
            loading={loadingStates}
          />

          <DropdownPicker
            label={t('City', 'شہر')}
            placeholder={t('Select your city', 'اپنا شہر چنیں')}
            items={cities}
            selectedValue={selectedCity}
            onSelect={setSelectedCity}
            disabled={!selectedState}
            loading={loadingCities}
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
                {t('Continue', 'آگے بڑھیں')}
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
    marginBottom: Spacing.sm,
  },
  welcomeSubtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.lg,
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
