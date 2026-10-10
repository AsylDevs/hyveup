import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { FormStep } from '@/components/FormStep';
import { KeyFilled } from '@/components/Glyphs';
import { TextField } from '@/components/ui';
import { VerifyCode } from '@/components/VerifyCode';

/** Password reset: forgot → code → new. */
export default function PasswordStep() {
  const { step = 'forgot', email } = useLocalSearchParams<{ step: string; email?: string }>();

  if (step === 'code') {
    return (
      <VerifyCode
        title="Code eingeben"
        email={email}
        onSubmit={() => router.push({ pathname: '/password/[step]', params: { step: 'new' } })}
      />
    );
  }
  if (step === 'new') return <NewPassword />;
  return <Forgot />;
}

function Forgot() {
  const [email, setEmail] = useState('');
  return (
    <FormStep
      icon={<KeyFilled size={56} />}
      title="Passwort vergessen"
      subtitle="Gib hier deine E-Mail-Adresse ein. Wir schicken dir einen Code, um dein Passwort zurückzusetzen."
      cta="Bestätigen"
      canSubmit={email.includes('@')}
      onSubmit={() => router.push({ pathname: '/password/[step]', params: { step: 'code', email } })}>
      <TextField placeholder="E-Mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
    </FormStep>
  );
}

function NewPassword() {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  return (
    <FormStep
      icon={<KeyFilled size={56} />}
      title="Neues Passwort erstellen"
      subtitle="Vergib ein neues Passwort mit mindestens 8 Zeichen."
      cta="Bestätigen"
      canSubmit={pw.length >= 8 && pw === pw2}
      onSubmit={() => router.dismissTo('/login')}>
      <TextField placeholder="Passwort" value={pw} onChangeText={setPw} secure />
      <TextField placeholder="Passwort wiederholen" value={pw2} onChangeText={setPw2} secure />
      {pw2 && pw !== pw2 ? <Text style={{ color: '#D92D20', fontSize: 12 }}>Die Passwörter stimmen nicht überein.</Text> : null}
    </FormStep>
  );
}
