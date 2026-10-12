import { router } from 'expo-router';
import { useState } from 'react';

import { FormStep } from '@/components/FormStep';
import { Trash } from '@/components/icons';
import { TextField } from '@/components/ui';
import { useApp } from '@/store/app';
import { colors } from '@/theme';

/** The word people type to confirm, so the account is never deleted by a stray tap. */
const CONFIRM_WORD = 'LÖSCHEN';

/**
 * "Konto löschen" (from Profil): deletes the account for good, as the App Store and Play Store
 * require. Users are addressed with "du", companies with "Sie".
 */
export default function AccountDelete() {
  const profile = useApp((s) => s.profile);
  const deleteAccount = useApp((s) => s.deleteAccount);
  const [word, setWord] = useState('');
  const company = profile?.type === 'company';

  const subtitle = company
    ? 'Ihr Konto, Ihr Veranstalterprofil, alle Ihre Events mit Bildern und Deals werden endgültig gelöscht. Das kann nicht rückgängig gemacht werden.'
    : 'Dein Profil, deine Likes, gesicherten Deals und deine eigenen Events werden endgültig gelöscht. Das kann nicht rückgängig gemacht werden.';

  return (
    <FormStep
      back="arrow"
      icon={<Trash size={52} color={colors.primary} strokeWidth={1.5} />}
      title="Konto löschen"
      subtitle={subtitle}
      cta="Konto endgültig löschen"
      canSubmit={!!profile && word.trim().toLocaleUpperCase('de-DE') === CONFIRM_WORD}
      onSubmit={async () => {
        await deleteAccount();
        router.replace('/login');
      }}>
      <TextField
        placeholder={company ? `Geben Sie ${CONFIRM_WORD} ein` : `Gib ${CONFIRM_WORD} ein`}
        value={word}
        onChangeText={setWord}
        autoCapitalize="characters"
        autoCorrect={false}
        accessibilityLabel={`Zur Bestätigung ${CONFIRM_WORD} eingeben`}
      />
    </FormStep>
  );
}
