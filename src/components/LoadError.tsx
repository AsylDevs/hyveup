import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/Text';
import { Button } from '@/components/ui';
import { colors, fonts } from '@/theme';

/**
 * "… konnte nicht geladen werden." with a hint and "Erneut versuchen", for screens that load one
 * thing (event page, organizer profile, own events on Profil). Same look as the event screens' message.
 */
export function LoadError({
  title,
  text = 'Prüfe deine Internetverbindung und versuche es noch einmal.',
  onRetry,
  style,
}: {
  title: string;
  text?: string;
  onRetry: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.root, style]} accessibilityLiveRegion="polite">
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{text}</Text>
      <Button title="Erneut versuchen" compact onPress={onRetry} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: 8, paddingHorizontal: 24 },
  title: { fontFamily: fonts.medium, fontSize: 16, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
  button: { marginTop: 8, alignSelf: 'center', paddingHorizontal: 24 },
});
