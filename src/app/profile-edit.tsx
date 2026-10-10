import { router } from 'expo-router';
import { useState } from 'react';

import { FormStep } from '@/components/FormStep';
import { PersonFilled } from '@/components/Glyphs';
import { TextField } from '@/components/ui';
import { useApp } from '@/store/app';

/** "Persönliche Daten" — edit the signed-in profile. */
export default function ProfileEdit() {
  const profile = useApp((s) => s.profile);
  const update = useApp((s) => s.updateProfile);
  const [firstName, setFirstName] = useState(profile?.firstName ?? '');
  const [lastName, setLastName] = useState(profile?.lastName ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [city, setCity] = useState(profile?.city ?? 'München');

  return (
    <FormStep
      icon={<PersonFilled size={56} />}
      title="Persönliche Daten"
      cta="Speichern"
      canSubmit={!!firstName.trim()}
      onSubmit={() => {
        update({ firstName, lastName, username, bio, city });
        router.back();
      }}>
      <TextField placeholder="Vorname" value={firstName} onChangeText={setFirstName} />
      <TextField placeholder="Nachname" value={lastName} onChangeText={setLastName} />
      <TextField placeholder="Nutzername" value={username} onChangeText={setUsername} autoCapitalize="none" />
      <TextField placeholder="Stadt" value={city} onChangeText={setCity} />
      <TextField placeholder="Profilbeschreibung" value={bio} onChangeText={setBio} multilineHeight={120} />
    </FormStep>
  );
}
