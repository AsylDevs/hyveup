import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { Building2, LocateFixed, MapPin, Search, User } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FormStep } from '@/components/FormStep';
import { VerifyCode } from '@/components/VerifyCode';
import { HyveLogo, TextField } from '@/components/ui';
import { useApp, type AccountType, type Draft } from '@/store/app';
import { colors, fonts } from '@/theme';

/**
 * Registration flow from the Figma "Login" frames.
 *   User:    role → personal → credentials → verify → location → welcome
 *   Company: role → contact  → access      → verify → thanks   → welcome
 */
type Step = 'role' | 'personal' | 'contact' | 'credentials' | 'access' | 'verify' | 'location' | 'thanks' | 'welcome';

const nextStep: Record<AccountType, Partial<Record<Step, Step>>> = {
  user: { role: 'personal', personal: 'credentials', credentials: 'verify', verify: 'location', location: 'welcome' },
  company: { role: 'contact', contact: 'access', access: 'verify', verify: 'thanks', thanks: 'welcome' },
};

export default function RegisterStep() {
  const { step = 'role' } = useLocalSearchParams<{ step: Step }>();
  const draft = useApp((s) => s.draft);
  const update = useApp((s) => s.updateDraft);
  const complete = useApp((s) => s.completeRegistration);
  const type: AccountType = draft.type ?? 'user';
  const go = (s?: Step) => s && router.push({ pathname: '/register/[step]', params: { step: s } });
  const advance = () => go(nextStep[type][step as Step]);

  switch (step as Step) {
    case 'role':
      return <RoleStep onPick={(t) => { update({ type: t }); go(nextStep[t].role); }} />;
    case 'personal':
      return <Fields title="Persönliche Daten" fields={[['firstName', 'Vorname'], ['lastName', 'Nachname'], ['username', 'Nutzername'], ['bio', 'Profilbeschreibung', true]]} onSubmit={advance} />;
    case 'contact':
      return <Fields title="Kontaktdaten" fields={[['firstName', 'Name der Veranstalter:in'], ['phone', 'Telefonnummer'], ['address', 'Adresse']]} onSubmit={advance} />;
    case 'credentials':
    case 'access':
      return <Credentials title={step === 'access' ? 'Zugangsdaten' : 'Anmeldedaten'} onSubmit={advance} />;
    case 'verify':
      return <VerifyCode email={draft.email} onSubmit={advance} />;
    case 'location':
      return <LocationStep onSubmit={advance} />;
    case 'thanks':
      return (
        <FormStep
          centered
          showBack={false}
          title="Vielen Dank für Ihre Registrierung!"
          subtitle="Wir überprüfen Ihre Angaben und melden uns innerhalb von 48 Stunden per E-Mail bei Ihnen."
          cta="Alles klar!"
          onSubmit={advance}
        />
      );
    case 'welcome':
    default:
      return (
        <FormStep
          centered
          showBack={false}
          hero={<HyveLogo size={96} />}
          title="Willkommen bei hyve up!"
          subtitle={
            type === 'company'
              ? 'Teilen Sie Ihre Events mit der Community und erreichen Sie neue Gäste in Ihrer Stadt.'
              : 'Entdecke Events in deiner Nähe und erlebe deine Stadt neu.'
          }
          cta="Los geht’s!"
          onSubmit={() => {
            complete();
            router.dismissAll();
            router.replace('/karte');
          }}
        />
      );
  }
}

function RoleStep({ onPick }: { onPick: (t: AccountType) => void }) {
  const [picked, setPicked] = useState<AccountType>('user');
  const options: { id: AccountType; label: string; hint: string; icon: typeof User }[] = [
    { id: 'user', label: 'User', hint: 'Ich möchte Events entdecken', icon: User },
    { id: 'company', label: 'Unternehmen', hint: 'Ich möchte Events veranstalten', icon: Building2 },
  ];
  return (
    <FormStep title="Profil anlegen" subtitle="Wie möchtest du hyve up nutzen?" cta="Weiter" onSubmit={() => onPick(picked)}>
      {options.map((o) => {
        const active = picked === o.id;
        const Icon = o.icon;
        return (
          <Pressable
            key={o.id}
            onPress={() => setPicked(o.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={[styles.role, active && styles.roleActive]}>
            <View style={[styles.roleIcon, active && { backgroundColor: colors.primary }]}>
              <Icon size={22} color={active ? colors.white : colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.roleLabel}>{o.label}</Text>
              <Text style={styles.roleHint}>{o.hint}</Text>
            </View>
          </Pressable>
        );
      })}
    </FormStep>
  );
}

type FieldSpec = [key: string, placeholder: string, multiline?: boolean];

function Fields({ title, fields, onSubmit }: { title: string; fields: FieldSpec[]; onSubmit: () => void }) {
  const draft = useApp((s) => s.draft) as Record<string, string | undefined>;
  const update = useApp((s) => s.updateDraft);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map(([k]) => [k, draft[k] ?? ''])),
  );
  const required = fields.filter(([, , multiline]) => !multiline).map(([k]) => k);
  const ok = required.every((k) => values[k]?.trim());
  return (
    <FormStep
      title={title}
      cta="Weiter"
      canSubmit={ok}
      onSubmit={() => {
        update(values as Partial<Draft>);
        onSubmit();
      }}>
      {fields.map(([key, placeholder, multiline]) => (
        <TextField
          key={key}
          placeholder={placeholder}
          value={values[key]}
          onChangeText={(t) => setValues((v) => ({ ...v, [key]: t }))}
          multilineHeight={multiline ? 120 : undefined}
          autoCapitalize={key === 'username' ? 'none' : 'sentences'}
        />
      ))}
    </FormStep>
  );
}

function Credentials({ title, onSubmit }: { title: string; onSubmit: () => void }) {
  const update = useApp((s) => s.updateDraft);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const mismatch = pw2.length > 0 && pw !== pw2;
  const ok = email.includes('@') && pw.length >= 8 && pw === pw2;
  return (
    <FormStep
      title={title}
      subtitle="Dein Passwort braucht mindestens 8 Zeichen."
      cta="Weiter"
      canSubmit={ok}
      onSubmit={() => {
        update({ email: email.trim() });
        onSubmit();
      }}>
      <TextField placeholder="E-Mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <TextField placeholder="Passwort" value={pw} onChangeText={setPw} secure autoComplete="new-password" />
      <TextField placeholder="Passwort wiederholen" value={pw2} onChangeText={setPw2} secure autoComplete="new-password" />
      {mismatch ? <Text style={styles.error}>Die Passwörter stimmen nicht überein.</Text> : null}
    </FormStep>
  );
}

function LocationStep({ onSubmit }: { onSubmit: () => void }) {
  const update = useApp((s) => s.updateDraft);
  const [city, setCity] = useState('');
  const [locating, setLocating] = useState(false);

  const useCurrent = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        const [place] = await Location.reverseGeocodeAsync(pos.coords).catch(() => []);
        setCity(place?.city ?? 'München');
      } else {
        setCity('München');
      }
    } catch {
      setCity('München');
    } finally {
      setLocating(false);
    }
  };

  return (
    <FormStep
      title="Was ist deine Location?"
      subtitle="Wir zeigen dir Events in deiner Stadt."
      cta="Weiter"
      canSubmit={city.trim().length > 1}
      onSubmit={() => {
        update({ city: city.trim() });
        onSubmit();
      }}>
      <TextField placeholder="Suche nach einer Stadt" value={city} onChangeText={setCity} leading={<Search size={20} color={colors.textMuted} />} />
      <Pressable onPress={useCurrent} style={styles.locate} accessibilityRole="button">
        <LocateFixed size={20} color={colors.primary} />
        <Text style={styles.locateText}>{locating ? 'Standort wird ermittelt …' : 'Aktiviere deinen aktuellen Standort'}</Text>
      </Pressable>
      {city ? (
        <View style={styles.cityPill}>
          <MapPin size={16} color={colors.primary} />
          <Text style={styles.cityText}>{city}</Text>
        </View>
      ) : null}
    </FormStep>
  );
}

const styles = StyleSheet.create({
  role: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  roleIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  roleLabel: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text },
  roleHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2 },
  error: { fontFamily: fonts.regular, fontSize: 12, color: '#D92D20' },
  resend: { textAlign: 'center', fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  link: { fontFamily: fonts.semibold, color: colors.primary },
  locate: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  locateText: { fontFamily: fonts.medium, fontSize: 14, color: colors.primary },
  cityPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarySoft,
  },
  cityText: { fontFamily: fonts.medium, fontSize: 14, color: colors.primary },
});
