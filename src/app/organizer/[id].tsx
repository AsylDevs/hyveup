import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OrganizerProfile } from '@/components/Organizer';
import { BackButton } from '@/components/ui';
import { getOrganizer } from '@/data/events';
import { useEvents } from '@/store/app';
import { colors, fonts } from '@/theme';

/** Public organizer profile, opened from the organizer box on an event. */
export default function OrganizerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const all = useEvents();
  const events = useMemo(() => all.filter((e) => e.organizer.id === id), [all, id]);
  const organizer = getOrganizer(id) ?? events[0]?.organizer;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/karte'));

  if (!organizer) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <Text style={styles.h2}>Veranstalter nicht gefunden.</Text>
      </View>
    );
  }

  return <OrganizerProfile organizer={organizer} events={events} onBack={back} bottomSpace={insets.bottom + 32} />;
}

const styles = StyleSheet.create({
  missing: { flex: 1, paddingHorizontal: 16, gap: 24, backgroundColor: colors.white },
  h2: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
});
