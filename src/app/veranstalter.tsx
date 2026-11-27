import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { SplashLogo } from '@/components/ui';
import { startApp, useApp } from '@/store/app';
import { colors } from '@/theme';

/**
 * hyveup.de/veranstalter: the link for organizer mails and flyers. Opens the company sign-up
 * ("Kontaktdaten") directly instead of splash, onboarding, login and "Profil anlegen".
 * Someone already signed in goes to the map.
 */
export default function OrganizerSignUpLink() {
  useEffect(() => {
    let active = true;
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    Promise.race([startApp().catch(() => {}), wait(4000)]).then(() => {
      if (!active) return;
      const { profile, updateDraft } = useApp.getState();
      if (profile) {
        router.replace('/karte');
        return;
      }
      updateDraft({ type: 'company' });
      router.replace({ pathname: '/register/[step]', params: { step: 'contact' } });
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={styles.root} accessibilityLabel="hyve up für Veranstalter wird geladen">
      <SplashLogo width={196} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingBottom: 24 },
});
