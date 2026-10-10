import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { FormStep } from '@/components/FormStep';
import { TextField } from '@/components/ui';
import { colors, fonts } from '@/theme';

/**
 * Password reset from the final Figma frames: forgot → code → new.
 * Plain arrow back, no badge, the block centred on the screen, "Bestätigen" on every step.
 */
export default function PasswordStep() {
  const { step = 'forgot' } = useLocalSearchParams<{ step: string }>();
  if (step === 'code') return <CodeStep />;
  if (step === 'new') return <NewPassword />;
  return <Forgot />;
}

function Forgot() {
  const [email, setEmail] = useState('');
  return (
    <FormStep
      back="arrow"
      centered
      title="Passwort vergessen?"
      subtitle="Gib hier deine E-Mail Adresse ein, um dein Passwort zurückzusetzen."
      cta="Bestätigen"
      canSubmit={/^\S+@\S+\.\S+$/.test(email.trim())}
      onSubmit={() => router.push({ pathname: '/password/[step]', params: { step: 'code' } })}>
      <TextField
        placeholder="E-Mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
    </FormStep>
  );
}

function CodeStep() {
  const [code, setCode] = useState('');
  const [resent, setResent] = useState(false);
  return (
    <FormStep
      back="arrow"
      centered
      title="Code eingeben"
      subtitle="Gib hier den Bestätigungscode ein, den wir dir zugeschickt haben."
      cta="Bestätigen"
      canSubmit={code.length >= 4}
      onSubmit={() => router.push({ pathname: '/password/[step]', params: { step: 'new' } })}
      footer={
        resent ? (
          <Text style={styles.footer}>Wir haben dir einen neuen Code geschickt.</Text>
        ) : (
          <Text style={styles.footer}>
            Nichts erhalten?{' '}
            <Text style={styles.link} onPress={() => setResent(true)} accessibilityRole="button">
              Sende den Code erneut.
            </Text>
          </Text>
        )
      }>
      <TextField
        placeholder="Code"
        value={code}
        onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={6}
      />
    </FormStep>
  );
}

function NewPassword() {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const tooShort = pw.length > 0 && pw.length < 8;
  const mismatch = pw2.length > 0 && pw !== pw2;
  return (
    <FormStep
      back="arrow"
      centered
      title="Neues Passwort erstellen"
      subtitle="Vergib ein neues Passwort."
      cta="Bestätigen"
      canSubmit={pw.length >= 8 && pw === pw2}
      onSubmit={() => router.dismissTo('/login')}>
      <TextField placeholder="Passwort" value={pw} onChangeText={setPw} secure autoComplete="new-password" textContentType="newPassword" />
      <TextField
        placeholder="Passwort wiederholen"
        value={pw2}
        onChangeText={setPw2}
        secure
        autoComplete="new-password"
        textContentType="newPassword"
      />
      {tooShort ? <Text style={styles.error}>Das Passwort braucht mindestens 8 Zeichen.</Text> : null}
      {mismatch ? <Text style={styles.error}>Die Passwörter stimmen nicht überein.</Text> : null}
    </FormStep>
  );
}

const styles = StyleSheet.create({
  footer: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
  link: { fontFamily: fonts.semibold, color: colors.primary },
  error: { fontFamily: fonts.regular, fontSize: 12, color: '#D92D20', marginTop: -12 },
});
