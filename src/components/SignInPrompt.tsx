import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LegalLinks } from '@/components/LegalLinks';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Text } from '@/components/Text';
import { Button } from '@/components/ui';
import { GUEST_TABS, guestSavesText, type SignInReason } from '@/lib/guest';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

/** Opens the login screen with a line saying why; after logging in it returns here. */
export function askToSignIn(reason: SignInReason) {
  router.push({ pathname: '/login', params: { reason, back: '1' } });
}

/**
 * A tab a guest can't use yet (Erstelle, Profil): a short reason with "Anmelden" and "Registrieren",
 * built from the app's empty-state style (centred title, muted line, purple button).
 */
export function SignInPrompt({ tab }: { tab: keyof typeof GUEST_TABS }) {
  const { title, text } = GUEST_TABS[tab];
  // A guest's hearts stay on this device until they log in or sign up.
  const saves = useApp((s) => Object.values(s.liked).filter(Boolean).length);
  const savesText = tab === 'profile' ? guestSavesText(saves) : null;
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.text}>{text}</Text>
        {savesText ? <Text style={styles.saves}>{savesText}</Text> : null}
        <Button title="Anmelden" onPress={() => askToSignIn(tab)} style={styles.button} />
        <Button variant="outline" title="Registrieren" onPress={() => router.push('/register/role')} style={styles.button} />
      </View>
      {tab === 'profile' ? <LegalLinks /> : null}
      <View style={{ height: TAB_BAR_SPACE + 16 }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  body: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8, paddingHorizontal: 47 },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.textMuted, textAlign: 'center', marginBottom: 16 },
  saves: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 20, color: colors.primary, textAlign: 'center', marginTop: -8, marginBottom: 16 },
  button: { alignSelf: 'stretch', marginTop: 8 },
});
