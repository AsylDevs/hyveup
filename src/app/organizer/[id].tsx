import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OrganizerProfile } from '@/components/Organizer';
import { BackButton } from '@/components/ui';
import { useOrganizer } from '@/store/app';
import { colors, fonts } from '@/theme';

/** Public organizer profile, opened from the organizer box on an event. */
export default function OrganizerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { organizer, events } = useOrganizer(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/karte'));

  if (organizer === undefined) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
      </View>
    );
  }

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
