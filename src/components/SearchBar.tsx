import type { ComponentType } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { maxFontScale, Text } from '@/components/Text';
import { Search } from '@/components/icons';
import { colors, fonts, shadow } from '@/theme';

type Props = {
  value: string;
  onPress?: () => void;
  trailingIcon?: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  trailingLabel?: string;
  onTrailingPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** The rounded white search pill that sits on top of the map, list and Entdecke feed. */
export function SearchBar({ value, onPress, trailingIcon: Trailing, trailingLabel, onTrailingPress, style }: Props) {
  return (
    <View style={[styles.bar, shadow(1), style]}>
      <Pressable
        accessibilityRole="search"
        accessibilityLabel={`Suche: ${value}`}
        onPress={onPress}
        style={styles.main}>
        <Search size={24} color={colors.text} strokeWidth={1.8} />
        <Text style={styles.text} numberOfLines={1} maxFontSizeMultiplier={maxFontScale.tight}>
          {value}
        </Text>
      </Pressable>
      {Trailing ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={trailingLabel}
          onPress={onTrailingPress}
          hitSlop={10}
          style={styles.trailing}>
          <Trailing size={24} color={colors.text} strokeWidth={1.8} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 24,
    paddingRight: 20,
  },
  // The radius only shapes the keyboard focus ring on the web; the pill itself is drawn by `bar`.
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, height: '100%', borderRadius: 28 },
  text: { fontFamily: fonts.medium, fontSize: 18, color: colors.text, flex: 1 },
  trailing: { paddingLeft: 12, height: '100%', justifyContent: 'center' },
});
