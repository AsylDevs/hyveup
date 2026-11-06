import { createElement, type ChangeEvent, type MouseEvent } from 'react';
import { StyleSheet, View } from 'react-native';

import { maxFontScale, Text } from '@/components/Text';
import type { DateTimeFieldProps } from '@/components/DateTimeField.types';
import { germanDay } from '@/lib/schedule';
import { colors, fonts } from '@/theme';

export type { DateTimeFieldProps };

/**
 * Web version: shows the value the German way ("29.01.2025", "18:00", whatever the browser's
 * language) and lays the browser's own date or time input invisibly over it, so a click opens
 * the browser's calendar or time list.
 */
export function DateTimeField({ mode, value, onChange, placeholder, accessibilityLabel, minimumDate, maximumDate, bare, style }: DateTimeFieldProps) {
  const input = createElement('input', {
    type: mode,
    value: value ?? '',
    min: mode === 'date' ? minimumDate : undefined,
    max: mode === 'date' ? maximumDate : undefined,
    step: mode === 'time' ? 300 : undefined,
    'aria-label': accessibilityLabel,
    onChange: (e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value || null),
    onClick: (e: MouseEvent<HTMLInputElement>) => {
      try {
        e.currentTarget.showPicker?.();
      } catch {
        // Older browsers open their picker on their own or let people type.
      }
    },
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      margin: 0,
      padding: 0,
      border: 'none',
      opacity: 0,
      cursor: 'pointer',
      fontSize: 16,
    },
  });
  const shown = value ? (mode === 'date' ? germanDay(value) : value) : placeholder;
  return (
    <View style={[bare ? styles.bare : styles.box, style]}>
      <Text style={[styles.text, !value && { color: colors.textMuted }]} numberOfLines={1} maxFontSizeMultiplier={maxFontScale.heading}>
        {shown}
      </Text>
      {input}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { minHeight: 48, borderRadius: 10, backgroundColor: colors.white, paddingHorizontal: 18, justifyContent: 'center' },
  bare: { minHeight: 48, justifyContent: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
});
