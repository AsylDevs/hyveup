import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/Text';
import { Button } from '@/components/ui';
import type { EventsView } from '@/lib/eventsView';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

const COPY: Record<Exclude<EventsView, 'list'>, { title: string; text?: string }> = {
  loading: { title: 'Events werden geladen …' },
  error: {
    title: 'Events konnten nicht geladen werden.',
    text: 'Prüfe deine Internetverbindung und versuche es noch einmal.',
  },
  empty: {
    title: 'Gerade sind keine Events geplant.',
    text: 'Schau bald wieder vorbei oder erstelle selbst ein Event.',
  },
  filtered: {
    title: 'Keine Events für diese Filter.',
    text: 'Probier ein anderes Datum, eine andere Kategorie oder einen anderen Preis.',
  },
};

/**
 * Loading, error and empty message for the event screens (map carousel, list, feed), with the
 * matching action: try again, create an event, or reset the filters.
 */
export function EventsState({
  view,
  tone = 'light',
  style,
}: {
  view: Exclude<EventsView, 'list'>;
  /** `dark` for the black feed background. */
  tone?: 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
}) {
  const loadEvents = useApp((s) => s.loadEvents);
  const resetFilters = useApp((s) => s.resetFilters);
  const { title, text } = COPY[view];
  const dark = tone === 'dark';

  return (
    <View style={[styles.root, style]} accessibilityLiveRegion="polite">
      {view === 'loading' ? <ActivityIndicator color={dark ? colors.white : colors.primary} /> : null}
      <Text style={[styles.title, dark && { color: colors.white }]}>{title}</Text>
      {text ? <Text style={[styles.text, dark && { color: colors.textSoft }]}>{text}</Text> : null}
      {view === 'error' ? <Button title="Erneut versuchen" compact onPress={() => void loadEvents()} style={styles.button} /> : null}
      {view === 'empty' ? (
        <Button title="Event erstellen" compact onPress={() => router.navigate('/erstelle')} style={styles.button} />
      ) : null}
      {view === 'filtered' ? <Button title="Filter zurücksetzen" compact onPress={resetFilters} style={styles.button} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: 8, paddingHorizontal: 24 },
  title: {
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.text,
    textAlign: 'center',
  },
  text: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
  button: { marginTop: 8, alignSelf: 'center', paddingHorizontal: 24 },
});
