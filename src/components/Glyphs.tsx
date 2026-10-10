import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/theme';

type GlyphProps = { size?: number; color?: string };

/** Solid person used in the circular badge on "Persönliche Daten" / "Anmeldedaten". */
export function PersonFilled({ size = 48, color = colors.primary }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={7.2} r={4.2} fill={color} />
      <Path d="M3.8 20.2c0-4 3.6-6.6 8.2-6.6s8.2 2.6 8.2 6.6c0 .8-.6 1.3-1.3 1.3H5.1c-.7 0-1.3-.5-1.3-1.3Z" fill={color} />
    </Svg>
  );
}

/** Solid key used on the "Bestätigungscode" and password screens. */
export function KeyFilled({ size = 48, color = colors.primary }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fillRule="evenodd"
        d="M15.5 2a6.5 6.5 0 0 0-6.2 8.5L2.6 17.2a1 1 0 0 0-.3.7V21a1 1 0 0 0 1 1h2.5a1 1 0 0 0 1-1v-1.3h1.5a1 1 0 0 0 1-1v-1.4h1.4a1 1 0 0 0 .7-.3l1.1-1.1A6.5 6.5 0 1 0 15.5 2Zm1.6 3.6a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8Z"
        fill={color}
      />
    </Svg>
  );
}

/** Solid map pin used on the "Was ist deine Location?" screen. */
export function PinFilled({ size = 48, color = colors.primary }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fillRule="evenodd"
        d="M12 1.5a8 8 0 0 0-8 8c0 5.4 6 11.2 7.2 12.3a1.2 1.2 0 0 0 1.6 0C14 20.7 20 14.9 20 9.5a8 8 0 0 0-8-8Zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
        fill={color}
      />
    </Svg>
  );
}

/** Map pin standing on a map; the list-view toggle in the Figma search bar (from the old Android app). */
export function MapPinOnMap({ size = 24, color = colors.text }: GlyphProps) {
  const stroke = { fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M18 8c0 3.6-3.9 7.4-5.4 8.8a1 1 0 0 1-1.2 0C9.9 15.4 6 11.6 6 8a6 6 0 0 1 12 0Z"
        {...stroke}
      />
      <Circle cx={12} cy={8} r={2} {...stroke} />
      <Path d="M8.7 14H5a1 1 0 0 0-.9.7l-2 6A1 1 0 0 0 3 22h18a1 1 0 0 0 .9-1.3l-2-6a1 1 0 0 0-.9-.7h-3.7" {...stroke} />
    </Svg>
  );
}
