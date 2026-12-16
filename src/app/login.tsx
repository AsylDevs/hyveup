import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { api, ApiError, messageOf } from '@/api';
import { AppleIcon, GoogleIcon } from '@/components/BrandIcons';
import { LegalLinks } from '@/components/LegalLinks';
import { Button, TextField } from '@/components/ui';
import { eventImages } from '@/data/events';
import { signInSubtitle } from '@/lib/guest';
import { socialProviders } from '@/lib/socialLogin';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

// Fixed per build: which backend, which providers are switched on, which platform.
const providers = socialProviders(api.kind, process.env.EXPO_PUBLIC_AUTH_PROVIDERS, Platform.OS);

export default function Login() {
  const insets = useSafeAreaInsets();
  const login = useApp((s) => s.login);
  const loginWithProvider = useApp((s) => s.loginWithProvider);
  const browseAsGuest = useApp((s) => s.browseAsGuest);
  // Opened from something a guest tapped (save, voucher, Erstelle, Profil): say why, and go back there afterwards.
  const { reason, back } = useLocalSearchParams<{ reason?: string; back?: string }>();
  const returnBack = back === '1' && router.canGoBack();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      await action();
      if (returnBack) router.back();
      else router.replace('/karte');
    } catch (e) {
      // Signed up but never confirmed: a new code is on its way, so go and enter it.
      if (e instanceof ApiError && e.code === 'email_not_confirmed') router.push('/register/verify');
      else setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    if (!email.includes('@') || password.length < 4) {
      setError('Bitte gib deine E-Mail und dein Passwort ein.');
      return;
    }
    run(() => login(email.trim(), password));
  };

  const social = (provider: 'google' | 'apple') => run(() => loginWithProvider(provider));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={styles.hero}>
          <Image source={eventImages.concert} accessibilityLabel="" style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.6)', '#FFFFFF']} locations={[0.45, 0.75, 1]} style={StyleSheet.absoluteFill} />
        </View>

        <View style={styles.body}>
          <Text style={styles.title}>Welcome Hyvers!</Text>
          <Text style={styles.subtitle}>{signInSubtitle(reason)}</Text>

          <View style={{ gap: 16, marginTop: 28 }}>
            <TextField
              placeholder="E-Mail"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <TextField
              placeholder="Passwort"
              value={password}
              onChangeText={setPassword}
              secure
              autoComplete="current-password"
              textContentType="password"
              onSubmitEditing={submit}
            />
          </View>
          <Text style={styles.forgot} onPress={() => router.push('/password/forgot')}>
            Passwort vergessen?
          </Text>
          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Button title="Login" onPress={submit} loading={busy} style={{ marginTop: 24 }} />

          {providers.length > 0 ? (
            <View style={{ gap: 16, marginTop: 36 }}>
              {providers.includes('google') ? (
                <Button variant="outline" title="Mit Google fortfahren" icon={<GoogleIcon size={16} />} onPress={() => social('google')} />
              ) : null}
              {providers.includes('apple') ? (
                <Button variant="outline" title="Mit Apple fortfahren" icon={<AppleIcon size={18} />} onPress={() => social('apple')} />
              ) : null}
            </View>
          ) : null}

          <Text style={styles.register}>
            Neu hier?{' '}
            <Text style={styles.registerLink} onPress={() => router.push('/register/role')}>
              Registrieren!
            </Text>
          </Text>
          {/* Events can be seen without an account (Apple guideline 5.1.1); saving and vouchers ask to log in. */}
          <Text
            style={styles.guest}
            accessibilityRole="button"
            onPress={() => {
              if (returnBack) return router.back();
              browseAsGuest();
              router.replace('/karte');
            }}>
            {returnBack ? 'Zurück ohne Anmeldung' : 'Ohne Konto umsehen'}
          </Text>
          <LegalLinks />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: { height: 230 },
  body: { paddingHorizontal: 47, marginTop: -6 },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.text, textAlign: 'center' },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 26,
    paddingHorizontal: 4,
  },
  forgot: { alignSelf: 'flex-end', marginTop: 8, fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  error: { marginTop: 8, fontFamily: fonts.regular, fontSize: 12, color: '#D92D20' },
  register: { textAlign: 'center', marginTop: 40, fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  registerLink: { fontFamily: fonts.semibold, color: colors.primary },
  guest: { alignSelf: 'center', marginTop: 16, padding: 4, fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted, textDecorationLine: 'underline' },
});
