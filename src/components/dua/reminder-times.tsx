import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Spacing } from '@/constants/theme';
import { useTranslate } from '@/contexts/language-context';
import { useAppColorScheme } from '@/hooks/use-app-color-scheme';
import { useAppColors } from '@/hooks/use-app-colors';
import { formatTime, toTimeString } from '@/utils/dua-format';

interface ReminderTimesProps {
  times: string[];
  onChange: (times: string[]) => void;
}

export function ReminderTimes({ times, onChange }: ReminderTimesProps) {
  const t = useTranslate();
  const scheme = useAppColorScheme();
  const theme = useAppColors();
  const [iosTime, setIosTime] = useState<Date | null>(null);

  const add = (date: Date) => onChange([...new Set([...times, toTimeString(date)])].sort());

  const openPicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        mode: 'time',
        value: new Date(),
        onChange: (event, date) => {
          if (event.type === 'set' && date) add(date);
        },
      });
    } else {
      setIosTime(new Date());
    }
  };

  return (
    <View>
      <View style={styles.row}>
        {times.map((time) => (
          <TouchableOpacity
            key={time}
            onPress={() => onChange(times.filter((item) => item !== time))}
            accessibilityRole="button"
            accessibilityLabel={t(
              `Remove ${formatTime(time)} reminder`,
              `${formatTime(time)} کی یاد دہانی ہٹائیں`
            )}
            style={[styles.chip, { backgroundColor: theme.primary + '15', borderColor: theme.primary }]}
          >
            <Text style={[styles.chipText, { color: theme.primary }]}>{formatTime(time)}</Text>
            <Ionicons name="close" size={16} color={theme.primary} />
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          onPress={openPicker}
          accessibilityRole="button"
          style={[styles.chip, { borderColor: theme.border, backgroundColor: theme.card }]}
        >
          <Ionicons name="alarm-outline" size={18} color={theme.text} />
          <Text style={[styles.chipText, { color: theme.text }]}>
            {t('Add time', 'وقت شامل کریں')}
          </Text>
        </TouchableOpacity>
      </View>

      {iosTime ? (
        <View>
          <DateTimePicker
            mode="time"
            display="spinner"
            value={iosTime}
            themeVariant={scheme}
            onChange={(_event, date) => date && setIosTime(date)}
          />
          <View style={styles.row}>
            <TouchableOpacity
              onPress={() => {
                add(iosTime);
                setIosTime(null);
              }}
              style={[styles.chip, { backgroundColor: theme.primary, borderColor: theme.primary }]}
            >
              <Text style={[styles.chipText, { color: '#FFFFFF' }]}>
                {t('Add', 'شامل کریں')} {formatTime(toTimeString(iosTime))}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setIosTime(null)}
              style={[styles.chip, { borderColor: theme.border }]}
            >
              <Text style={[styles.chipText, { color: theme.text }]}>{t('Cancel', 'منسوخ')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  chipText: { fontSize: 15, fontWeight: '600' },
});
