import { useNetworkState } from 'expo-network';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { maxFontScale, Text } from '@/components/Text';
import { WifiOff } from '@/components/icons';
import { useApp } from '@/store/app';
import { colors, fonts, radius, shadow } from '@/theme';

/** Offline only when the system says so; an unknown state (`undefined`, at start) is not offline. */
export function isOffline(state: { isConnected?: boolean; isInternetReachable?: boolean | null }) {
  return state.isConnected === false || state.isInternetReachable === false;
}

/**
 * A small dark pill near the top of every screen while the phone or browser has no connection.
 * What is already loaded stays usable; taps go through it. Back online, the events reload.
 * Built from the app's styles (no Figma frame; on the design check list).
 */
export function OfflineBanner() {
  const offline = isOffline(useNetworkState());
  const insets = useSafeAreaInsets();
  const was = useRef(offline);

  useEffect(() => {
    // (The web reloads on the browser's "online" event already, in the root layout.)
    if (was.current && !offline && Platform.OS !== 'web') void useApp.getState().refreshEvents();
    was.current = offline;
  }, [offline]);

  if (!offline) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { top: insets.top + 76 }]}>
      <View style={[styles.pill, shadow(1)]} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <WifiOff size={16} color={colors.white} strokeWidth={2} />
        <Text style={styles.text} maxFontSizeMultiplier={maxFontScale.tight}>
          Keine Internetverbindung
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 10 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.text,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  text: { fontFamily: fonts.medium, fontSize: 14, color: colors.white },
});
