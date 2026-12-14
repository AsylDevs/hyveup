import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, messageOf, type AdminTeamOrganizer } from '@/api';
import { EventForm } from '@/components/EventForm';
import { LoadError } from '@/components/LoadError';
import { Text } from '@/components/Text';
import { BackButton } from '@/components/ui';
import { ADMIN_ONLY } from '@/lib/admin';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

/**
 * "Event eintragen" (Verwaltung → Veranstalter, team only): the Erstelle form for an organizer
 * without an account. The event appears under the organizer's name; the team member who enters it
 * can change, copy and delete it like an own event.
 */
export default function TeamEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const admin = useApp((s) => !!s.profile?.admin);
  const createEvent = useApp((s) => s.createEvent);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; organizer?: AdminTeamOrganizer | null; error?: string } | null>(null);
  const key = `${id}${attempt}${admin}`;

  useEffect(() => {
    if (!id || !admin) return;
    let active = true;
    api.admin.teamOrganizers().then(
      (list) => active && setLoaded({ key, organizer: list.find((o) => o.organizerId === id) ?? null }),
      (e: unknown) => active && setLoaded({ key, error: messageOf(e) }),
    );
    return () => {
      active = false;
    };
  }, [id, admin, key]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/verwaltung'));
  const current = loaded?.key === key ? loaded : undefined;

  if (!admin || current?.error || !current?.organizer) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        {!admin ? (
          <Text style={styles.h2}>{ADMIN_ONLY}</Text>
        ) : current?.error ? (
          <LoadError title="Veranstalter konnte nicht geladen werden." text={current.error} onRetry={() => setAttempt((a) => a + 1)} style={{ marginTop: 48 }} />
        ) : current ? (
          <Text style={styles.h2}>Diesen Veranstalter gibt es nicht.</Text>
        ) : (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
        )}
      </View>
    );
  }

  const organizer = current.organizer;
  return (
    <EventForm
      submitLabel="Event eintragen"
      notice={`Für „${organizer.name}“: Das Event erscheint unter diesem Veranstalter. Nur Infos aus seiner Website oder seinem Instagram, mit seinem Okay.`}
      onBack={back}
      onImport={(url) => api.admin.importEvent(url)}
      onImportImage={(image) => api.admin.importImage(image)}
      onSubmit={async (input, _weeks, more) => {
        const event = await createEvent({ ...input, organizerId: organizer.organizerId });
        // From a calendar page with more to enter, the form stays open with the next event.
        if (more) return;
        router.replace({ pathname: '/event/[id]', params: { id: event.id } });
      }}
    />
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, paddingHorizontal: 16, gap: 24, backgroundColor: colors.white },
  h2: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
});
