import { Image } from 'expo-image';
import { StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme';

const avatars: { source: ImageSourcePropType; left: string; top: string }[] = [
  { source: require('../../assets/images/events/avatar-emma.jpg'), left: '60%', top: '0%' },
  { source: require('../../assets/images/events/avatar-2.jpg'), left: '9%', top: '41%' },
  { source: require('../../assets/images/events/avatar-3.jpg'), left: '74%', top: '64%' },
];

/** Onboarding illustration "Lerne neue Menschen kennen": soft rings with people pinned around you. */
export function PeopleNearby() {
  return (
    <View style={styles.box} accessibilityLabel="Menschen in deiner Nähe">
      <View style={[styles.ring, { width: 260, height: 260, opacity: 0.45 }]} />
      <View style={[styles.ring, { width: 144, height: 144, opacity: 0.7 }]} />
      <View style={[styles.ring, { width: 68, height: 68 }]} />
      {avatars.map((a, i) => (
        <View key={i} style={[styles.pin, { left: a.left, top: a.top } as never]}>
          <Svg width={52} height={62} viewBox="0 0 52 62">
            <Path d="M26 0C11.6 0 0 11.6 0 26c0 15.4 18.6 31.6 23.4 35.3a4.2 4.2 0 0 0 5.2 0C33.4 57.6 52 41.4 52 26 52 11.6 40.4 0 26 0Z" fill={colors.primary} />
          </Svg>
          <Image source={a.source} accessibilityLabel="" style={styles.avatar} contentFit="cover" />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderRadius: 999, backgroundColor: '#E6DCF8' },
  pin: { position: 'absolute', width: 52, height: 62 },
  avatar: { position: 'absolute', top: 5, left: 5, width: 42, height: 42, borderRadius: 21 },
});
