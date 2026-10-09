import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton, Button } from '@/components/ui';
import { eventImages } from '@/data/events';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

const slides = [
  {
    image: eventImages.concertWide,
    title: 'Entdecke Events in\ndeiner Nähe!',
    text: 'Party, Workshops, Festivals – die Auswahl ist riesig. Finde das Event, das zu dir passt!',
  },
  {
    image: eventImages.party,
    title: 'Lerne neue\nMenschen kennen!',
    text: 'Vernetze dich mit Leuten, die deine Interessen teilen, und erlebt Events gemeinsam.',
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
        <View style={{ opacity: index === 0 ? 0 : 1 }} pointerEvents={index === 0 ? 'none' : 'auto'}>
          <BackButton onPress={() => setIndex((i) => Math.max(0, i - 1))} />
        </View>
        <Pressable onPress={done} hitSlop={12} accessibilityRole="button">
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <Image source={slide.image} style={styles.image} contentFit="cover" transition={200} />

      <View style={styles.copy}>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.text}>{slide.text}</Text>
      </View>

      <View style={styles.dots}>
        {slides.map((_, i) => (
          <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>

      <Button
        title="Los geht’s!"
        style={styles.cta}
        onPress={() => (index < slides.length - 1 ? setIndex(index + 1) : done())}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white, paddingHorizontal: 26 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  skip: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  image: { width: '100%', aspectRatio: 341 / 284, borderRadius: 12, marginTop: 28 },
  copy: { alignItems: 'center', marginTop: 40, gap: 16, minHeight: 150 },
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 'auto', marginBottom: 32 },
  dot: { width: 38, height: 5, borderRadius: 3, backgroundColor: '#ECECEC' },
  dotActive: { backgroundColor: colors.primary },
  cta: { marginBottom: 48 },
});
