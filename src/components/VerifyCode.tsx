import { useEffect, useState } from 'react';
import { StyleSheet, View, type TextStyle } from 'react-native';

import { messageOf } from '@/api';
import { maxFontScale, Text, TextInput } from '@/components/Text';
import { FormStep } from '@/components/FormStep';
import { KeyFilled } from '@/components/Glyphs';
import { colors, fonts } from '@/theme';

const LENGTH = 6;
const RESEND_AFTER = 30;

/** "Bestätigungscode" step of the sign-up: six code boxes and a resend countdown. */
export function VerifyCode({
  onSubmit,
  onResend,
  email,
  formal,
  title = 'Bestätigungscode',
  back,
  onBackWithoutHistory,
}: {
  /** Checks the code; a thrown error is shown under the button. */
  onSubmit: (code: string) => void | Promise<void>;
  onResend?: () => Promise<void>;
  /** Where the code went, shown so a typo is noticed. */
  email?: string;
  /** Company sign-up: "Sie". */
  formal?: boolean;
  title?: string;
  back?: 'button' | 'arrow';
  onBackWithoutHistory?: () => void;
}) {
  const [code, setCode] = useState('');
  const [focused, setFocused] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_AFTER);
  const [notice, setNotice] = useState<{ text: string; failed: boolean } | null>(null);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const resend = async () => {
    setNotice(null);
    setSeconds(RESEND_AFTER);
    try {
      await onResend?.();
      setNotice({ text: formal ? 'Wir haben Ihnen einen neuen Code geschickt.' : 'Wir haben dir einen neuen Code geschickt.', failed: false });
    } catch (e) {
      setSeconds(0);
      setNotice({ text: messageOf(e), failed: true });
    }
  };

  const to = email ? `an ${email}` : 'per E-Mail';
  return (
    <FormStep
      back={back}
      onBackWithoutHistory={onBackWithoutHistory}
      icon={<KeyFilled size={56} />}
      title={title}
      subtitle={
        formal
          ? `Bitte geben Sie den Bestätigungscode ein, den wir Ihnen ${to} gesendet haben. Nichts da? Schauen Sie auch im Spam-Ordner nach.`
          : `Bitte gib den Bestätigungscode ein, den wir dir ${to} gesendet haben. Nichts da? Schau auch im Spam-Ordner nach.`
      }
      cta="Bestätigen"
      canSubmit={code.length === LENGTH}
      onSubmit={() => onSubmit(code)}>
      <View>
        <View style={styles.boxes}>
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
            accessibilityLabel="Bestätigungscode eingeben"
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
        </View>
        <Text style={styles.resend}>
          {seconds > 0 ? (
            `Code erneut senden in 00:${String(seconds).padStart(2, '0')}`
          ) : (
            <Text
              style={styles.link}
              accessibilityRole="button"
              onPress={() => void resend()}>
              Code erneut senden
            </Text>
          )}
        </Text>
        {notice ? (
          <Text style={[styles.notice, notice.failed && styles.failed]} accessibilityRole="alert">
            {notice.text}
          </Text>
        ) : null}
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
  notice: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textMuted, marginTop: 8 },
  failed: { color: '#D92D20' },
  link: { fontFamily: fonts.semibold, color: colors.primary },
});
