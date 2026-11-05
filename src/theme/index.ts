import { Platform, type ViewStyle } from 'react-native';

/**
 * Design tokens taken from the "Finaler Entwurf" frames in the Hyve Up Figma file.
 */
export const colors = {
  primary: '#620CF6',
  primaryDark: '#5212C2',
  primarySoft: '#F1EBFE',
  text: '#0C0C0C',
  textMuted: '#6E6E6E',
  textSoft: '#B7B7B7',
  border: '#E4E4E4',
  divider: '#F0F0F0',
  chip: '#EBEBEB',
  background: '#FAFAFA',
  surface: '#FFFFFF',
  white: '#FFFFFF',
  black: '#000000',
  mapBase: '#F3F1F8',
  overlay: 'rgba(12, 12, 12, 0.35)',
} as const;

export const fonts = {
  regular: 'Rubik_400Regular',
  medium: 'Rubik_500Medium',
  semibold: 'Rubik_600SemiBold',
  bold: 'Rubik_700Bold',
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Soft drop shadow used by the search bar, cards and the floating tab bar. */
export function shadow(level: 1 | 2 = 1): ViewStyle {
  const opacity = level === 1 ? 0.08 : 0.14;
  const blur = level === 1 ? 16 : 24;
  return Platform.select<ViewStyle>({
    web: { boxShadow: `0px 4px ${blur}px rgba(17, 12, 34, ${opacity})` } as ViewStyle,
    default: {
      shadowColor: '#110C22',
      shadowOpacity: opacity,
      shadowRadius: blur / 2,
      shadowOffset: { width: 0, height: 4 },
      elevation: level === 1 ? 4 : 8,
    },
  })!;
}

/** Width of the phone frames in Figma; used to cap layouts on wide web screens. */
export const DESIGN_WIDTH = 414;
