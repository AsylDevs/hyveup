import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { PeopleNearby } from '@/components/PeopleNearby';
import { BackButton, Button } from '@/components/ui';
import { eventImages } from '@/data/events';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

const slides = [
  {
    key: 'events',
    title: 'Entdecke Events in\ndeiner Nähe!',
    text: 'Party, Workshops, Festivals – die Auswahl ist riesig. Finde das Event, das zu dir passt!',
  },
  {
    key: 'people',
    title: 'Lerne neue\nMenschen kennen',
    text: 'Vernetze dich mit anderen Hyvern und schaffe unvergessliche Momente!',
  },
];

export default function Onboarding() {
  const [index, setIndex] = useState(0);
  const finish = useApp((s) => s.finishOnboarding);
  const slide = slides[index];

  const done = () => {
    finish();
    router.replace('/login');
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <BackButton onPress={() => setIndex((i) => Math.max(0, i - 1))} />
        <Pressable onPress={done} hitSlop={12} accessibilityRole="button">
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.visual}>
        {slide.key === 'events' ? (
          <Image source={eventImages.concert} accessibilityLabel="" style={styles.image} contentFit="cover" transition={200} />
        ) : (
          <PeopleNearby />
        )}
      </View>

      <View style={styles.copy}>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.text}>{slide.text}</Text>
      </View>

      <View style={styles.dots}>
        {slides.map((s, i) => (
          <View key={s.key} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>

      <Button title="Los geht’s!" style={styles.cta} onPress={() => (index < slides.length - 1 ? setIndex(index + 1) : done())} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white, paddingHorizontal: 26 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  skip: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  visual: { width: '100%', aspectRatio: 341 / 284, marginTop: 28, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%', borderRadius: 12 },
  copy: { alignItems: 'center', marginTop: 40, gap: 16, minHeight: 150 },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.textMuted, textAlign: 'center', paddingHorizontal: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 'auto', marginBottom: 32 },
  dot: { width: 38, height: 5, borderRadius: 3, backgroundColor: '#ECECEC' },
  dotActive: { backgroundColor: colors.primary },
  cta: { marginBottom: 48 },
});
