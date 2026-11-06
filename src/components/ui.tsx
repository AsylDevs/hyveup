import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';

import { Text, TextInput } from '@/components/Text';
import { ArrowLeft, ChevronLeft, Eye, EyeOff, type LucideIcon } from '@/components/icons';
import { drinkSvg, hyveLogoSvg, splashLogoSvg } from '@/components/svg-sources';
import { colors, fonts, radius, shadow } from '@/theme';

/* ---------- Typography ---------- */

type TxtProps = {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  onPress?: () => void;
};

export function H1({ children, style, numberOfLines }: TxtProps) {
  return (
    <Text numberOfLines={numberOfLines} style={[styles.h1, style]}>
      {children}
    </Text>
  );
}

export function H2({ children, style, numberOfLines }: TxtProps) {
  return (
    <Text numberOfLines={numberOfLines} style={[styles.h2, style]}>
      {children}
    </Text>
  );
}

export function Label({ children, style }: TxtProps) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

export function Body({ children, style, numberOfLines, onPress }: TxtProps) {
  return (
    <Text numberOfLines={numberOfLines} onPress={onPress} style={[styles.body, style]}>
      {children}
    </Text>
  );
}

export function Muted({ children, style, numberOfLines }: TxtProps) {
  return (
    <Text numberOfLines={numberOfLines} style={[styles.muted, style]}>
      {children}
    </Text>
  );
}

/* ---------- Brand ---------- */

export function HyveLogo({ size = 56, color = colors.primary }: { size?: number; color?: string }) {
  return <SvgXml xml={hyveLogoSvg(color)} width={size} height={size} />;
}

export function SplashLogo({ width = 195, color = colors.white }: { width?: number; color?: string }) {
  return <SvgXml xml={splashLogoSvg(color)} width={width} height={(width * 192) / 195} />;
}

export function DrinkIcon({ size = 16, color = colors.white }: { size?: number; color?: string }) {
  return <SvgXml xml={drinkSvg(color)} width={size} height={size} />;
}

/* ---------- Buttons ---------- */

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'ghost';
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export function Button({ title, onPress, variant = 'primary', icon, disabled, loading, compact, style, textStyle }: ButtonProps) {
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        isPrimary && styles.buttonPrimary,
        variant === 'outline' && styles.buttonOutline,
        (pressed || disabled) && { opacity: disabled ? 0.5 : 0.85 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.white : colors.primary} />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.buttonText,
              compact && { fontSize: 14 },
              { color: isPrimary ? colors.white : variant === 'ghost' ? colors.primary : colors.text },
              variant === 'outline' && { fontFamily: fonts.regular, color: colors.text },
              textStyle,
            ]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon: Icon,
  onPress,
  tone = 'light',
  size = 40,
  label,
  style,
}: {
  icon: LucideIcon;
  onPress?: () => void;
  tone?: 'light' | 'white' | 'primary';
  size?: number;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = tone === 'primary' ? colors.primary : tone === 'white' ? colors.white : '#F4F4F4';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: 10, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' },
        tone === 'white' && shadow(1),
        pressed && { opacity: 0.8 },
        style,
      ]}>
      <Icon size={size * 0.5} color={tone === 'primary' ? colors.white : colors.text} strokeWidth={2} />
    </Pressable>
  );
}

export function BackButton({ onPress, tone = 'light' }: { onPress: () => void; tone?: 'light' | 'white' }) {
  return <IconButton icon={ChevronLeft} onPress={onPress} tone={tone} label="Zurück" />;
}

/** Plain "←" used on the password and company sign-up screens. */
export function ArrowBack({ onPress, color = colors.text }: { onPress: () => void; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Zurück"
      onPress={onPress}
      hitSlop={12}
      style={({ pressed }) => [{ width: 40, height: 40, justifyContent: 'center' }, pressed && { opacity: 0.6 }]}>
      <ArrowLeft size={26} color={color} strokeWidth={1.8} />
    </Pressable>
  );
}

/* ---------- Inputs ---------- */

type FieldProps = TextInputProps & {
  label?: string;
  secure?: boolean;
  trailing?: ReactNode;
  leading?: ReactNode;
  multilineHeight?: number;
  containerStyle?: StyleProp<ViewStyle>;
  variant?: 'outline' | 'filled';
};

export function TextField({
  label,
  secure,
  trailing,
  leading,
  multilineHeight,
  containerStyle,
  variant = 'outline',
  style,
  ...rest
}: FieldProps) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  return (
    <View style={containerStyle}>
      {label ? <Label style={{ marginBottom: 8 }}>{label}</Label> : null}
      <View
        style={[
          styles.field,
          variant === 'filled' && styles.fieldFilled,
          multilineHeight ? { height: multilineHeight, alignItems: 'flex-start', paddingTop: 14 } : null,
          focused && { borderColor: colors.primary },
        ]}>
        {leading}
        <TextInput
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secure ? hidden : undefined}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          multiline={!!multilineHeight}
          style={[styles.input, multilineHeight ? { height: multilineHeight - 28, textAlignVertical: 'top' } : null, style]}
          {...rest}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Passwort anzeigen' : 'Passwort verbergen'}
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}>
            {hidden ? <Eye size={22} color={colors.textMuted} /> : <EyeOff size={22} color={colors.textMuted} />}
          </Pressable>
        ) : (
          trailing
        )}
      </View>
    </View>
  );
}

/* ---------- Chips ---------- */

/**
 * "Selected" for a toggle button: `aria-pressed` on the web (ARIA allows no `aria-selected` on a
 * button), the selected state on iOS/Android.
 */
function toggleState(on: boolean | undefined) {
  if (on === undefined) return {};
  return Platform.OS === 'web' ? ({ 'aria-pressed': on } as object) : { 'aria-selected': on };
}

export function Chip({
  label,
  active,
  onPress,
  icon,
  tone = 'filter',
  style,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: ReactNode;
  tone?: 'filter' | 'tag' | 'outline';
  style?: StyleProp<ViewStyle>;
}) {
  const isTag = tone === 'tag';
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      {...toggleState(onPress ? !!active : undefined)}
      style={[
        styles.chip,
        isTag && styles.chipTag,
        tone === 'outline' && styles.chipOutline,
        active && { backgroundColor: colors.primary, borderColor: colors.primary },
        style,
      ]}>
      {icon}
      <Text
        style={[
          styles.chipText,
          isTag && styles.chipTagText,
          tone === 'outline' && { color: colors.text, fontFamily: fonts.regular, fontSize: 12 },
          active && { color: colors.white },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

/* ---------- Layout helpers ---------- */

export function Row({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }, style]} />;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 12 }}>
      <Text style={styles.section}>{title}</Text>
      {action ? (
        <Text onPress={onAction} style={styles.sectionAction}>
          {action}
        </Text>
      ) : null}
    </Row>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.bold, fontSize: 28, color: colors.text, letterSpacing: -0.3 },
  h2: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  label: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.text, lineHeight: 20 },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, lineHeight: 22 },
  section: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  sectionAction: { fontFamily: fonts.regular, fontSize: 14, color: colors.primary },
  button: {
    minHeight: 52,
    paddingVertical: 8,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  buttonCompact: { minHeight: 40, borderRadius: 10 },
  buttonPrimary: { backgroundColor: colors.primary },
  buttonOutline: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  buttonText: { fontFamily: fonts.medium, fontSize: 18 },
  field: {
    minHeight: 54,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fieldFilled: { borderColor: 'transparent', minHeight: 48, borderRadius: 10 },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 12,
    // Removes the browser focus ring on web; the field border shows focus instead.
    outlineStyle: 'none',
  } as unknown as TextStyle,
  chip: {
    minHeight: 36,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    backgroundColor: '#F0F0F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.primary },
  chipTag: { minHeight: 24, paddingHorizontal: 10, backgroundColor: colors.chip },
  chipTagText: { fontFamily: fonts.regular, fontSize: 12, color: colors.text },
  chipOutline: { minHeight: 30, paddingHorizontal: 10, backgroundColor: colors.white, borderColor: '#EFEFEF' },
});
