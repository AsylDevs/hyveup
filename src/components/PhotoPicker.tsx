import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import { messageOf } from '@/api';
import { photoSource } from '@/api/photo';
import { Camera } from '@/components/icons';
import { preparePhoto } from '@/lib/prepareImage';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

type Props = {
  /** `Profile.photo` of the signed-in account. */
  photo?: string | null;
  /** "Profilbild" for people, "Logo" for companies. */
  noun: 'Profilbild' | 'Logo';
  /** Shown in the circle while there is no picture (the screen's usual glyph). */
  placeholder: ReactNode;
};

/**
 * The round picture at the top of "Profil bearbeiten": tap to pick a photo from the library, which
 * is cropped square, scaled down and saved right away (no need to press "Speichern").
 */
export function PhotoCircle({ photo, noun, placeholder, busy, onPress }: Props & { busy: boolean; onPress: () => void }) {
  const source = photoSource(photo);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={source ? `${noun} ändern` : `${noun} hinzufügen`}
      onPress={onPress}
      disabled={busy}
      style={styles.circle}>
      {source ? <Image source={source} accessibilityLabel={noun} style={styles.image} contentFit="cover" transition={150} /> : placeholder}
      {busy ? (
        <View style={styles.busy}>
          <ActivityIndicator color={colors.white} />
        </View>
      ) : null}
      <View style={styles.badge}>
        <Camera size={16} color={colors.white} strokeWidth={2} />
      </View>
    </Pressable>
  );
}

/** Picture circle plus the "ändern / entfernen" line and errors, wired to the backend. */
export function usePhotoPicker({ photo, noun, placeholder }: Props) {
  const setPhoto = useApp((s) => s.setPhoto);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (work: () => Promise<void>) => {
    setError(null);
    setBusy(true);
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const pick = async () => {
    if (busy) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      // Phones offer a square crop; the web gets the centred square.
      allowsEditing: Platform.OS !== 'web',
      aspect: [1, 1],
    });
    const asset = !res.canceled ? res.assets[0] : undefined;
    if (!asset) return;
    await run(async () => {
      const prepared = await preparePhoto(asset.uri, asset.width, asset.height);
      await setPhoto({ uri: prepared.uri, data: prepared.base64 });
    });
  };

  const remove = () => run(() => setPhoto(null));

  const circle = <PhotoCircle photo={photo} noun={noun} placeholder={placeholder} busy={busy} onPress={pick} />;
  const footer = (
    <View style={styles.footer}>
      <View style={styles.actions}>
        <Text accessibilityRole="button" onPress={busy ? undefined : pick} suppressHighlighting style={styles.action}>
          {photo ? `${noun} ändern` : `${noun} hinzufügen`}
        </Text>
        {photo ? (
          <Text
            accessibilityRole="button"
            accessibilityLabel={`${noun} entfernen`}
            onPress={busy ? undefined : remove}
            suppressHighlighting
            style={styles.remove}>
            Entfernen
          </Text>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
  return { circle, footer };
}

const SIZE = 120;

const styles = StyleSheet.create({
  circle: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  image: { width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
  busy: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: SIZE / 2,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { alignItems: 'center', gap: 8, marginTop: -12, marginBottom: 24 },
  actions: { flexDirection: 'row', gap: 20 },
  action: { fontFamily: fonts.medium, fontSize: 14, color: colors.primary },
  remove: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  error: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: '#D92D20', textAlign: 'center' },
});
