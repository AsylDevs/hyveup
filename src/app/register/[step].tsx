import * as Location from 'expo-location';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { FormStep } from '@/components/FormStep';
import { TermsNotice } from '@/components/LegalLinks';
import { PersonFilled, PinFilled } from '@/components/Glyphs';
import { VerifyCode } from '@/components/VerifyCode';
import { WelcomeScreen } from '@/components/WelcomeScreen';
import { ArrowRight, Building2, Check, Navigation, Search, User } from '@/components/icons';
import { TextField } from '@/components/ui';
import { eventImages } from '@/data/events';
import { checkBirthday } from '@/lib/birthday';
import { formatBirthday } from '@/lib/format';
import { track } from '@/lib/track';
import { useApp, type AccountType, type Draft } from '@/store/app';
import { colors, fonts } from '@/theme';

/**
 * Registration flow from the final Figma "Login" frames.
 *   User:    role → personal → credentials → verify → location → welcome
 *   Company: role → contact  → access      → verify → thanks   → welcome
 */
type Step = 'role' | 'personal' | 'contact' | 'credentials' | 'access' | 'verify' | 'location' | 'thanks' | 'welcome';

const nextStep: Record<AccountType, Partial<Record<Step, Step>>> = {
  user: { role: 'personal', personal: 'credentials', credentials: 'verify', verify: 'location', location: 'welcome' },
  company: { role: 'contact', contact: 'access', access: 'verify', verify: 'thanks', thanks: 'welcome' },
};

/** The account type a step belongs to; `role`, `verify` and `welcome` are shared. */
const stepType: Partial<Record<Step, AccountType>> = {
  personal: 'user',
  credentials: 'user',
  location: 'user',
  contact: 'company',
  access: 'company',
  thanks: 'company',
};

export default function RegisterStep() {
  const { step = 'role' } = useLocalSearchParams<{ step: Step }>();
  const draft = useApp((s) => s.draft);
  const update = useApp((s) => s.updateDraft);
  const verifySignUp = useApp((s) => s.verifySignUp);
  const resendSignUpCode = useApp((s) => s.resendSignUpCode);
  const pending = useApp((s) => s.pendingSignUp);
  const forgetPending = useApp((s) => s.forgetPendingSignUp);
  const finishRegistration = useApp((s) => s.finishRegistration);
  // Most steps belong to one account type, so a reload or a direct link (hyveup.de/veranstalter)
  // keeps the right flow even though the draft isn't saved on the device.
  const type: AccountType = stepType[step as Step] ?? draft.type ?? pending?.type ?? 'user';
  const go = (s?: Step) => s && router.push({ pathname: '/register/[step]', params: { step: s } });
  // The funnel: someone opened the sign-up (counted once per visit, whatever step they land on).
  useEffect(() => {
    if (step !== 'welcome') track('signup_start');
  }, [step]);
  const advance = () => {
    if (draft.type !== type) update({ type });
    // The funnel splits the sign-up: details filled in, then the code sent (in the store's signUp).
    if (step === 'personal' || step === 'contact') track('signup_details');
    go(nextStep[type][step as Step]);
  };

  switch (step as Step) {
    case 'role':
      return (
        <RoleStep
          onPick={(t) => {
            update({ type: t });
            go(nextStep[t].role);
          }}
        />
      );
    case 'personal':
      return (
        <Fields
          title="Persönliche Daten"
          fields={[
            ['firstName', 'Vorname'],
            // Only the first name (greeting, profile) and the birthday (minimum age 16) are needed.
            ['lastName', 'Nachname', true],
            ['username', 'Nutzername', true],
            ['birthday', 'Geburtstag'],
          ]}
          hint="Deinen Geburtstag sieht niemand außer uns: Wir brauchen ihn nur, weil hyve up ab 16 ist."
          onSubmit={advance}
        />
      );
    case 'contact':
      return (
        <Fields
          title="Kontaktdaten"
          icon={<BuildingBadge />}
          back="arrow"
          fields={[
            ['orgName', 'Name der Veranstaltungsorganisation'],
            ['phone', 'Telefonnummer'],
            ['address', 'Adresse'],
          ]}
          onSubmit={advance}
        />
      );
    case 'credentials':
      // After a reload the details typed one step earlier are gone: ask for them again instead of
      // making an account without them.
      if (!draft.firstName?.trim() || !draft.birthday) return <Redirect href={{ pathname: '/register/[step]', params: { step: 'personal' } }} />;
      return <Credentials title="Anmeldedaten" type="user" onSubmit={advance} />;
    case 'access':
      if (!draft.orgName?.trim()) return <Redirect href={{ pathname: '/register/[step]', params: { step: 'contact' } }} />;
      return <Credentials title="Zugangsdaten" type="company" icon={<BuildingBadge />} back="arrow" formal onSubmit={advance} />;
    case 'verify':
      return (
        <VerifyCode
          back={type === 'company' ? 'arrow' : 'button'}
          email={pending?.email}
          formal={type === 'company'}
          onResend={resendSignUpCode}
          // After a reload (or a restart) there is nothing to go back to: start over with the details.
          onBackWithoutHistory={() => {
            forgetPending();
            router.replace({ pathname: '/register/[step]', params: { step: type === 'company' ? 'contact' : 'personal' } });
          }}
          onSubmit={async (code) => {
            await verifySignUp(code);
            // The account says what it is: after a reload or from the login the draft doesn't.
            const confirmed = useApp.getState().profile?.type ?? type;
            update({ type: confirmed });
            go(nextStep[confirmed].verify);
          }}
        />
      );
    case 'location':
      return <LocationStep onSubmit={advance} />;
    case 'thanks':
      return (
        <FormStep
          back="none"
          icon={<Check size={60} color={colors.primary} strokeWidth={2.4} />}
          title="Vielen Dank für Ihre Registrierung!"
          subtitle="Wir überprüfen Ihre Daten in Kürze. Sobald die Verifizierung abgeschlossen ist, erhalten Sie von uns eine Benachrichtigung per E-Mail!"
          cta="Alles klar!"
          onSubmit={advance}
        />
      );
    case 'welcome':
    default:
      return (
        <WelcomeScreen
          image={type === 'company' ? eventImages.dancing : eventImages.party}
          title={'Willkommen\nbei hyve up!'}
          subtitle={type === 'company' ? 'Teilen Sie Ihre Events – einfach und schnell!' : 'Entdecke Events in deiner Nähe!'}
          cta="Los geht’s!"
          onPress={() => {
            finishRegistration();
            router.dismissAll();
            router.replace('/karte');
          }}
        />
      );
  }
}

/** "Profil anlegen": two large cards; tapping one continues with that account type. */
function RoleStep({ onPick }: { onPick: (t: AccountType) => void }) {
  const options: { id: AccountType; label: string; icon: typeof User }[] = [
    { id: 'user', label: 'User', icon: User },
    { id: 'company', label: 'Unternehmen', icon: Building2 },
  ];
  return (
    <SafeAreaView style={styles.roleRoot}>
      <View style={styles.roleColumn}>
        <Text style={styles.roleTitle}>Profil anlegen</Text>
        <View style={{ gap: 40, marginTop: 72 }}>
          {options.map((o, i) => {
            const primary = i === 0;
            const Icon = o.icon;
            const tint = primary ? colors.white : colors.text;
            return (
              <Pressable
                key={o.id}
                onPress={() => onPick(o.id)}
                accessibilityRole="button"
                accessibilityLabel={`Als ${o.label} registrieren`}
                style={({ pressed }) => [styles.roleCard, primary ? styles.roleCardPrimary : null, pressed && { opacity: 0.85 }]}>
                <Icon size={32} color={tint} strokeWidth={1.6} />
                <View style={styles.roleRow}>
                  <Text style={[styles.roleLabel, { color: tint }]}>{o.label}</Text>
                  <ArrowRight size={24} color={tint} strokeWidth={1.6} />
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

type FieldSpec = [key: keyof Draft, placeholder: string, optional?: boolean];

/** Outlined building in the grey circle on the company sign-up steps. */
function BuildingBadge() {
  return <Building2 size={56} color={colors.primary} strokeWidth={1.5} />;
}

function Fields({
  title,
  fields,
  onSubmit,
  icon = <PersonFilled size={56} />,
  back,
  hint,
}: {
  title: string;
  fields: FieldSpec[];
  onSubmit: () => void;
  icon?: ReactNode;
  back?: 'button' | 'arrow';
  /** A line under the fields (why something is asked). */
  hint?: string;
}) {
  const draft = useApp((s) => s.draft);
  const update = useApp((s) => s.updateDraft);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map(([k]) => [k, String(draft[k] ?? '')])),
  );
  const birthday = fields.some(([k]) => k === 'birthday') ? checkBirthday(values.birthday ?? '') : null;
  const ok = fields.every(([k, , optional]) => optional || values[k]?.trim()) && (!birthday || birthday.ok);
  return (
    <FormStep
      back={back}
      icon={icon}
      title={title}
      cta="Weiter"
      canSubmit={ok}
      onSubmit={() => {
        update(values as Draft);
        onSubmit();
      }}>
      {fields.map(([key, placeholder, optional]) => (
        <TextField
          key={key}
          placeholder={optional ? `${placeholder} (optional)` : placeholder}
          value={values[key]}
          onChangeText={(t) => setValues((v) => ({ ...v, [key]: key === 'birthday' ? formatBirthday(t) : t }))}
          keyboardType={key === 'birthday' ? 'number-pad' : key === 'phone' ? 'phone-pad' : 'default'}
          autoComplete={key === 'phone' ? 'tel' : key === 'address' ? 'street-address' : undefined}
          autoCapitalize={key === 'username' ? 'none' : key === 'orgName' ? 'sentences' : 'words'}
        />
      ))}
      {birthday?.message ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {birthday.message}
        </Text>
      ) : null}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </FormStep>
  );
}

function Credentials({
  title,
  type,
  onSubmit,
  icon = <PersonFilled size={56} />,
  back,
  formal,
}: {
  title: string;
  /** The account this step creates (also when the page was reloaded and the draft is gone). */
  type: AccountType;
  onSubmit: () => void;
  icon?: ReactNode;
  back?: 'button' | 'arrow';
  /** Company sign-up: "Sie" in the terms line. */
  formal?: boolean;
}) {
  const signUp = useApp((s) => s.signUp);
  const updateDraft = useApp((s) => s.updateDraft);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const mismatch = pw2.length > 0 && pw !== pw2;
  const tooShort = pw.length > 0 && pw.length < 8;
  const ok = email.includes('@') && pw.length >= 8 && pw === pw2;
  return (
    <FormStep
      back={back}
      icon={icon}
      title={title}
      cta="Weiter"
      canSubmit={ok}
      footer={<TermsNotice formal={formal} />}
      onSubmit={async () => {
        // Creates the account and sends the confirmation code.
        updateDraft({ type });
        await signUp(email, pw);
        onSubmit();
      }}>
      <TextField placeholder="E-Mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <TextField placeholder="Passwort" value={pw} onChangeText={setPw} secure autoComplete="new-password" />
      <TextField placeholder="Passwort wiederholen" value={pw2} onChangeText={setPw2} secure autoComplete="new-password" />
      {tooShort ? <Text style={styles.error}>Das Passwort braucht mindestens 8 Zeichen.</Text> : null}
      {mismatch ? <Text style={styles.error}>Die Passwörter stimmen nicht überein.</Text> : null}
    </FormStep>
  );
}

function LocationStep({ onSubmit }: { onSubmit: () => void }) {
  const updateProfile = useApp((s) => s.updateProfile);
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
      icon={<PinFilled size={56} />}
      title={'Was ist deine\nLocation?'}
      cta="Weiter"
      canSubmit={city.trim().length > 1}
      onSubmit={async () => {
        // The account exists by now (the code was confirmed), so the city goes straight to the profile.
        await updateProfile({ city: city.trim() });
        onSubmit();
      }}>
      <TextField
        placeholder="Suche nach einer Stadt"
        value={city}
        onChangeText={setCity}
        leading={<Search size={18} color={colors.textMuted} />}
        style={{ fontSize: 14 }}
      />
      <Pressable onPress={useCurrent} style={styles.locate} accessibilityRole="button">
        <Navigation size={18} color={colors.textMuted} />
        <Text style={styles.locateText}>{locating ? 'Standort wird ermittelt …' : 'Aktiviere deinen aktuellen Standort'}</Text>
      </Pressable>
    </FormStep>
  );
}

const styles = StyleSheet.create({
  roleRoot: { flex: 1, backgroundColor: colors.white, paddingHorizontal: 24 },
  roleColumn: { width: '100%', maxWidth: 322, alignSelf: 'center', marginTop: 160 },
  roleTitle: { fontFamily: fonts.bold, fontSize: 30, color: colors.text, textAlign: 'center', letterSpacing: -0.3 },
  roleCard: {
    height: 150,
    borderRadius: 28,
    backgroundColor: '#EFEFEF',
    paddingHorizontal: 40,
    paddingVertical: 28,
    justifyContent: 'space-between',
  },
  roleCardPrimary: { backgroundColor: colors.primary },
  roleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roleLabel: { fontFamily: fonts.semibold, fontSize: 17 },
  hint: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textMuted },
  error: { fontFamily: fonts.regular, fontSize: 12, color: '#D92D20', marginTop: -12 },
  locate: {
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locateText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
});
