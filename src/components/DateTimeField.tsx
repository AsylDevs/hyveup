import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { maxFontScale, Text } from '@/components/Text';
import { BottomSheet } from '@/components/BottomSheet';
import type { DateTimeFieldProps } from '@/components/DateTimeField.types';
import { Button } from '@/components/ui';
import { germanDay, hhmmOf, isoDay, toDate } from '@/lib/schedule';
import { colors, fonts } from '@/theme';

export type { DateTimeFieldProps };

/** A filled field that opens the system date or time picker (Android dialog, iOS sheet). */
export function DateTimeField({ mode, value, onChange, placeholder, accessibilityLabel, minimumDate, maximumDate, bare, style }: DateTimeFieldProps) {
  const [draft, setDraft] = useState<Date | null>(null);

  const current = () => {
    if (mode === 'date') return value ? toDate(value) : minimumDate ? toDate(minimumDate) : new Date();
    return toDate(isoDay(new Date()), value ?? '18:00');
  };
  const commit = (date: Date) => onChange(mode === 'date' ? isoDay(date) : hhmmOf(date));
  const limits = {
    minimumDate: mode === 'date' && minimumDate ? toDate(minimumDate) : undefined,
    maximumDate: mode === 'date' && maximumDate ? toDate(maximumDate) : undefined,
  };

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: current(), mode, is24Hour: true, ...limits, onValueChange: (_, date) => commit(date) });
    } else {
      setDraft(current());
    }
  };

  const shown = value ? (mode === 'date' ? germanDay(value) : value) : placeholder;
  return (
    <>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={value ? { text: shown } : undefined}
        style={[bare ? styles.bare : styles.box, style]}>
        <Text style={[styles.text, !value && { color: colors.textMuted }]} numberOfLines={1} maxFontSizeMultiplier={maxFontScale.heading}>
          {shown}
        </Text>
      </Pressable>
      {Platform.OS === 'ios' ? (
        <BottomSheet visible={!!draft} onClose={() => setDraft(null)}>
          <View style={styles.sheet}>
            {draft ? (
              <DateTimePicker
                value={draft}
                mode={mode}
                display={mode === 'date' ? 'inline' : 'spinner'}
                locale="de-DE"
                minuteInterval={mode === 'time' ? 5 : undefined}
                accentColor={colors.primary}
                themeVariant="light"
                {...limits}
                onValueChange={(_, date) => setDraft(date)}
              />
            ) : null}
            <Button
              title="Übernehmen"
              onPress={() => {
                if (draft) commit(draft);
                setDraft(null);
              }}
            />
          </View>
        </BottomSheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: 48, borderRadius: 10, backgroundColor: colors.white, paddingHorizontal: 18, justifyContent: 'center' },
  bare: { minHeight: 48, justifyContent: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  sheet: { paddingHorizontal: 20, gap: 12 },
});
