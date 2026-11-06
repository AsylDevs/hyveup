import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { maxFontScale, Text } from '@/components/Text';
import { CirclePlay, CirclePlus, MapPin, User, type LucideIcon } from '@/components/icons';
import { colors, fonts, shadow } from '@/theme';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const items: Record<string, { label: string; icon: LucideIcon }> = {
  karte: { label: 'Karte', icon: MapPin },
  entdecke: { label: 'Entdecke', icon: CirclePlay },
  erstelle: { label: 'Erstelle', icon: CirclePlus },
  profil: { label: 'Profil', icon: User },
};

/** Floating pill tab bar from the Figma design (Karte · Entdecke · Erstelle · Profil). */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}>
      <View accessibilityRole="tablist" style={[styles.bar, shadow(2)]}>
        {state.routes.map((route, index) => {
          const item = items[route.name];
          if (!item) return null;
          const focused = state.index === index;
          const tint = focused ? colors.primary : colors.textMuted;
          const Icon = item.icon;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              aria-selected={focused}
              accessibilityLabel={item.label}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
              }}
              style={styles.item}>
              <Icon size={26} color={tint} strokeWidth={1.7} />
              <Text maxFontSizeMultiplier={maxFontScale.tight} style={[styles.label, { color: tint, fontFamily: focused ? fonts.semibold : fonts.regular }]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const TAB_BAR_SPACE = 68 + 16 + 28;

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, alignItems: 'center' },
  bar: {
    width: '100%',
    maxWidth: 420,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
  },
  item: { alignItems: 'center', justifyContent: 'center', gap: 4, minWidth: 64, height: '100%' },
  label: { fontSize: 11 },
});
