import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_600SemiBold } from '@expo-google-fonts/rubik/600SemiBold';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';

import { OfflineBanner } from '@/components/OfflineBanner';
import { useReminders } from '@/lib/useReminders';
import { startApp, useApp } from '@/store/app';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({ Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold, Rubik_700Bold });

  // Restore the session and load the events on every way in, not only through the splash: a shared
  // link or a reload on the web opens a screen directly. Runs once per app start.
  useEffect(() => {
    startApp().catch(() => {});
  }, []);

  // Back in the foreground after a while, or back online in the browser: reload stale or failed events.
  useEffect(() => {
    const refresh = () => void useApp.getState().refreshEvents();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const online = Platform.OS === 'web' && typeof window !== 'undefined';
    if (online) window.addEventListener('online', refresh);
    return () => {
      sub.remove();
      if (online) window.removeEventListener('online', refresh);
    };
  }, []);

  // Reminders for saved events on iOS and Android (nothing on the web).
  useReminders(loaded || !!error);

  useEffect(() => {
    if (!loaded && !error) return;
    SplashScreen.hideAsync();
    if (Platform.OS === 'web') hideWebSplash();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  const stack = (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.white } }}>
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="event/[id]" />
      </Stack>
      <OfflineBanner />
    </>
  );

  // On a desktop browser, show the app in a phone-width column like the Figma frames.
  if (Platform.OS === 'web') {
    return (
      <View style={styles.webOuter}>
        <View style={styles.webInner}>{stack}</View>
      </View>
    );
  }
  return stack;
}

/** Fades out the purple splash from public/index.html that covers the page while the bundle loads. */
function hideWebSplash() {
  const splash = typeof document === 'undefined' ? null : document.getElementById('web-splash');
  if (!splash) return;
  splash.classList.add('hidden');
  setTimeout(() => splash.remove(), 300);
}

const styles = StyleSheet.create({
  webOuter: { flex: 1, backgroundColor: '#EDEAF5', alignItems: 'center' },
  webInner: { flex: 1, width: '100%', maxWidth: 480, backgroundColor: colors.white, overflow: 'hidden' },
});
