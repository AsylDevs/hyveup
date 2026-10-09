import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { FormStep } from '@/components/FormStep';
import { TextField } from '@/components/ui';
import { colors, fonts } from '@/theme';

/** "Bestätigungscode" / "Code eingeben" step shared by registration and password reset. */
export function VerifyCode({ email, onSubmit, title = 'Bestätigungscode' }: { email?: string; onSubmit: () => void; title?: string }) {
  const [code, setCode] = useState('');
  const [resent, setResent] = useState(false);
  return (
    <FormStep
      title={title}
      subtitle={`Bitte gib den Bestätigungscode ein, den wir dir${email ? ` an ${email}` : ''} geschickt haben.`}
      cta="Bestätigen"
      canSubmit={code.length >= 4}
      onSubmit={onSubmit}
      footer={
        <Text style={styles.resend}>
          {resent ? 'Neuer Code wurde gesendet.' : 'Nichts erhalten? '}
          {!resent ? (
            <Text style={styles.link} onPress={() => setResent(true)}>
              Code erneut senden
            </Text>
          ) : null}
        </Text>
      }>
      <TextField
        placeholder="Code"
        value={code}
        onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 8))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        style={{ letterSpacing: 4, fontFamily: fonts.medium, fontSize: 18 }}
      />
    </FormStep>
  );
}


const styles = StyleSheet.create({
  resend: { textAlign: 'center', fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  link: { fontFamily: fonts.semibold, color: colors.primary },
});
