import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { SplashLogo } from '@/components/ui';
import { shouldResume } from '@/lib/pendingSignUp';
import { startApp, useApp } from '@/store/app';
import { colors } from '@/theme';

/** Purple splash ("hyve up – bee ready") that routes to onboarding, login or the app. */
export default function Splash() {
  useEffect(() => {
    let active = true;
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    // Wait for the saved state and the session check, so a signed-in person goes straight to the
    // map. A slow backend doesn't hold the splash for more than a few seconds.
    const ready = Promise.race([startApp().catch(() => {}), wait(4000)]);
    Promise.all([wait(1400), ready]).then(() => {
      if (!active) return;
      const { profile, guest, hasOnboarded, pendingSignUp } = useApp.getState();
      // Closed while fetching the code from the mail app: go on where the sign-up stopped.
      if (!profile && shouldResume(pendingSignUp)) {
        router.replace({ pathname: '/register/[step]', params: { step: 'verify' } });
        return;
      }
      router.replace(profile || guest ? '/karte' : hasOnboarded ? '/login' : '/onboarding');
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={styles.root} accessibilityLabel="hyve up – bee ready">
      <SplashLogo width={196} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingBottom: 24 },
});
