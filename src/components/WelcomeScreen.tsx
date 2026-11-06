import { Image, type ImageSource } from 'expo-image';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/Text';
import { HyveLogo } from '@/components/ui';
import { colors, fonts } from '@/theme';

type Props = {
  image: ImageSource | number;
  title: string;
  subtitle: string;
  cta: string;
  onPress: () => void;
};

/** "Willkommen bei hyve up!": photo on top, purple wave below with logo and call to action. */
export function WelcomeScreen({ image, title, subtitle, cta, onPress }: Props) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height } = useWindowDimensions();
  const width = Math.min(windowWidth, 480);
  const photoHeight = Math.round(height * 0.47);
  const waveHeight = 44;

  return (
    <View style={styles.root}>
      <Image source={image} accessibilityLabel="" style={{ width: '100%', height: photoHeight + waveHeight }} contentFit="cover" />
      {/* Wave edge between the photo and the purple panel, with the thin light line from the design. */}
      <Svg
        width={width}
        height={waveHeight}
        viewBox={`0 0 ${width} ${waveHeight}`}
        preserveAspectRatio="none"
        style={{ position: 'absolute', top: photoHeight, left: 0 }}>
        <Path
          d={`M0 10 C ${width * 0.28} 46, ${width * 0.55} 40, ${width * 0.78} 14 S ${width * 0.95} 4, ${width} 12 V ${waveHeight} H 0 Z`}
          fill={colors.primary}
        />
        <Path
          d={`M0 10 C ${width * 0.28} 46, ${width * 0.55} 40, ${width * 0.78} 14 S ${width * 0.95} 4, ${width} 12`}
          stroke="#FFE3EC"
          strokeWidth={2}
          fill="none"
        />
      </Svg>
      <View style={[styles.panel, { paddingBottom: insets.bottom + 48 }]}>
        <HyveLogo size={78} color={colors.white} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.cta, pressed && { opacity: 0.85 }]}>
          <Text style={styles.ctaText}>{cta}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary },
  panel: { flex: 1, alignItems: 'center', paddingHorizontal: 32, marginTop: -2, paddingTop: 8 },
  title: {
    fontFamily: fonts.bold,
    fontSize: 36,
    lineHeight: 48,
    color: colors.white,
    textAlign: 'center',
    marginTop: 18,
  },
  subtitle: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.white, textAlign: 'center', marginTop: 14 },
  cta: {
    marginTop: 32,
    height: 48,
    paddingHorizontal: 36,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.primary },
});
