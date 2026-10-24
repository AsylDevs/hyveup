import { router } from 'expo-router';
import { useState } from 'react';

import { FormStep } from '@/components/FormStep';
import { PersonFilled } from '@/components/Glyphs';
import { usePhotoPicker } from '@/components/PhotoPicker';
import { Building2 } from '@/components/icons';
import { TextField } from '@/components/ui';
import { useApp, type Profile } from '@/store/app';
import { colors } from '@/theme';

/** Edit the signed-in profile: "Persönliche Daten" for users, "Kontaktdaten" for companies. */
export default function ProfileEdit() {
  const profile = useApp((s) => s.profile);
  return profile?.type === 'company' ? <CompanyEdit profile={profile} /> : <UserEdit profile={profile} />;
}

function UserEdit({ profile }: { profile: Profile | null }) {
  const update = useApp((s) => s.updateProfile);
  const [firstName, setFirstName] = useState(profile?.firstName ?? '');
  const [lastName, setLastName] = useState(profile?.lastName ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [city, setCity] = useState(profile?.city ?? 'München');
  const picture = usePhotoPicker({ photo: profile?.photo, noun: 'Profilbild', placeholder: <PersonFilled size={56} /> });

  return (
    <FormStep
      icon={picture.circle}
      iconFooter={picture.footer}
      title="Persönliche Daten"
      cta="Speichern"
      canSubmit={!!firstName.trim()}
      onSubmit={async () => {
        await update({ firstName: firstName.trim(), lastName: lastName.trim(), username: username.trim(), bio: bio.trim(), city: city.trim() });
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

function CompanyEdit({ profile }: { profile: Profile }) {
  const update = useApp((s) => s.updateProfile);
  const [orgName, setOrgName] = useState(profile.orgName ?? profile.firstName);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [address, setAddress] = useState(profile.address ?? '');
  const [email, setEmail] = useState(profile.email);
  const logo = usePhotoPicker({
    photo: profile.photo,
    noun: 'Logo',
    placeholder: <Building2 size={56} color={colors.primary} strokeWidth={1.5} />,
  });

  return (
    <FormStep
      back="arrow"
      icon={logo.circle}
      iconFooter={logo.footer}
      title="Kontaktdaten"
      cta="Speichern"
      canSubmit={!!orgName.trim()}
      onSubmit={async () => {
        await update({ orgName: orgName.trim(), firstName: orgName.trim(), phone: phone.trim(), address: address.trim(), email: email.trim() });
        router.back();
      }}>
      <TextField placeholder="Name der Veranstaltungsorganisation" value={orgName} onChangeText={setOrgName} />
      <TextField placeholder="Telefonnummer" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <TextField placeholder="Adresse" value={address} onChangeText={setAddress} />
      <TextField placeholder="E-Mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
    </FormStep>
  );
}
