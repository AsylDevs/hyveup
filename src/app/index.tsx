import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { SplashLogo } from '@/components/ui';
import { useApp } from '@/store/app';
import { colors } from '@/theme';

/** Purple splash ("hyve up – bee ready") that routes to onboarding, login or the app. */
export default function Splash() {
  useEffect(() => {
    const t = setTimeout(() => {
      const { profile, hasOnboarded } = useApp.getState();
      router.replace(profile ? '/karte' : hasOnboarded ? '/login' : '/onboarding');
    }, 1400);
    return () => clearTimeout(t);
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
