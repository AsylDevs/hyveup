/**
 * Text and TextInput for the whole app (lint blocks the ones from 'react-native').
 *
 * iOS and Android grow text with the system text size. These wrappers cap that growth: running text
 * at 200 % (`maxFontScale.normal`, what WCAG asks for), text from 24 px up (headings, already large)
 * and text fields at 150 %, the way iOS grows big text less than small text. Places with a fixed
 * height (tab bar, pills, map badges) pass `maxFontSizeMultiplier={maxFontScale.tight}`.
 *
 * The web ignores the system text size, so the smoke test simulates it: it sets
 * `window.__HYVE_FONT_SCALE__` before the app loads and these wrappers scale font sizes and line
 * heights the way the phones do, capped the same way. Without that flag nothing changes.
 */
import type { ComponentRef, Ref } from 'react';
import {
  Platform,
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  useWindowDimensions,
} from 'react-native';

export const maxFontScale = {
  /** Running text, headings, buttons: up to 200 %. */
  normal: 2,
  /** Headings (24 px and up), text fields, menu rows with long words ("Nutzungsbedingungen"). */
  heading: 1.5,
  /** Text in a box of fixed height (tab bar, chips, badges, the code boxes). */
  tight: 1.3,
} as const;

const simulatedScale =
  Platform.OS === 'web'
    ? Number((globalThis as { __HYVE_FONT_SCALE__?: unknown }).__HYVE_FONT_SCALE__) || 1
    : 1;

/** Font size and line height as a phone at `scale` would draw them, capped at `max` (web only). */
export function scaleTextStyle(
  style: StyleProp<TextStyle>,
  max: number | null | undefined,
  scale = simulatedScale,
): StyleProp<TextStyle> {
  // Like React Native, 0 or null means "no cap".
  const factor = Math.min(scale, max ? max : Infinity);
  if (factor <= 1) return style;
  const flat = StyleSheet.flatten(style) ?? {};
  const extra: TextStyle = {};
  // Text without its own size inherits the (already scaled) size of the text around it.
  if (typeof flat.fontSize === 'number') extra.fontSize = flat.fontSize * factor;
  if (typeof flat.lineHeight === 'number') extra.lineHeight = flat.lineHeight * factor;
  return [style, extra];
}

/** Text from this size up counts as a heading and grows at most to `maxFontScale.heading`. */
const HEADING_SIZE = 24;

/** The cap for a text without its own `maxFontSizeMultiplier`. */
export function defaultFontScale(style: StyleProp<TextStyle>) {
  const size = StyleSheet.flatten(style)?.fontSize;
  return typeof size === 'number' && size >= HEADING_SIZE ? maxFontScale.heading : maxFontScale.normal;
}

export function Text({ maxFontSizeMultiplier, style, ...props }: TextProps) {
  if (maxFontSizeMultiplier === undefined) maxFontSizeMultiplier = defaultFontScale(style);
  return (
    <RNText
      {...props}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={simulatedScale > 1 ? scaleTextStyle(style, maxFontSizeMultiplier) : style}
    />
  );
}

/**
 * True when the system text size is clearly above normal (or simulated on the web): one-line titles
 * may then take two lines instead of shrinking to "T…".
 */
export function useLargeText() {
  const { fontScale } = useWindowDimensions();
  return Math.max(fontScale, simulatedScale) > maxFontScale.tight;
}

export type TextInputRef = ComponentRef<typeof RNTextInput>;

export function TextInput({
  maxFontSizeMultiplier = maxFontScale.heading,
  style,
  ...props
}: TextInputProps & { ref?: Ref<TextInputRef> }) {
  return (
    <RNTextInput
      {...props}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={simulatedScale > 1 ? scaleTextStyle(style, maxFontSizeMultiplier) : style}
    />
  );
}
