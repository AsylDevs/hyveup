import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type TextStyle } from 'react-native';

import { maxFontScale, Text, TextInput, type TextInputRef } from '@/components/Text';
import { FormStep } from '@/components/FormStep';
import { KeyFilled } from '@/components/Glyphs';
import { colors, fonts } from '@/theme';

const LENGTH = 6;
const RESEND_AFTER = 30;

/** "Bestätigungscode" step of the sign-up: six code boxes and a resend countdown. */
export function VerifyCode({
  onSubmit,
  onResend,
  title = 'Bestätigungscode',
  back,
}: {
  /** Checks the code; a thrown error is shown under the button. */
  onSubmit: (code: string) => void | Promise<void>;
  onResend?: () => Promise<void>;
  title?: string;
  back?: 'button' | 'arrow';
}) {
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_AFTER);
  const input = useRef<TextInputRef>(null);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  return (
    <FormStep
      back={back}
      icon={<KeyFilled size={56} />}
      title={title}
      subtitle="Bitte gib den Bestätigungscode ein, den wir dir per E-Mail zugesendet haben."
      cta="Bestätigen"
      canSubmit={code.length === LENGTH}
      onSubmit={() => onSubmit(code)}>
      <View>
        <Pressable onPress={() => input.current?.focus()} style={styles.boxes} accessibilityLabel="Bestätigungscode eingeben">
          {Array.from({ length: LENGTH }, (_, i) => {
            const active = focused && (i === code.length || (i === LENGTH - 1 && code.length === LENGTH));
            return (
              <View key={i} style={[styles.box, active && styles.boxActive]}>
                <Text style={styles.digit} maxFontSizeMultiplier={maxFontScale.tight}>{code[i] ?? ''}</Text>
              </View>
            );
          })}
          {/* One real input sits on top of the boxes so paste, autofill and SMS codes work. */}
          <TextInput
            ref={input}
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, LENGTH))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={LENGTH}
            caretHidden
            style={styles.hiddenInput}
          />
        </Pressable>
        <Text style={styles.resend}>
          {seconds > 0 ? (
            `Code erneut senden in 00:${String(seconds).padStart(2, '0')}`
          ) : (
            <Text
              style={styles.link}
              accessibilityRole="button"
              onPress={() => {
                setSeconds(RESEND_AFTER);
                onResend?.().catch(() => setSeconds(0));
              }}>
              Code erneut senden
            </Text>
          )}
        </Text>
      </View>
    </FormStep>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', justifyContent: 'space-between' },
  box: {
    width: 44,
    height: 56,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderColor: colors.primary },
  digit: { fontFamily: fonts.semibold, fontSize: 22, color: colors.text },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.011,
    color: 'transparent',
    fontSize: 1,
    outlineStyle: 'none',
  } as unknown as TextStyle,
  resend: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 12 },
  link: { fontFamily: fonts.semibold, color: colors.primary },
});
