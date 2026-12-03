import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import type { HyveEvent } from '@/api';
import { EventForm } from '@/components/EventForm';
import { LoadError } from '@/components/LoadError';
import { BackButton } from '@/components/ui';
import { createWeekly, type CreatedByDate } from '@/lib/repeat';
import { nextWeekSameDay, weeklyDates } from '@/lib/schedule';
import { fetchEvent, useApp } from '@/store/app';
import { colors, fonts } from '@/theme';
import { canEditEvent } from '@/lib/editing';

/**
 * "Als neues Event kopieren" (from "Event bearbeiten"): the Erstelle form filled with an own event,
 * dated one week later, so a weekly night is posted again in a minute. Cover, feed item and deal
 * come along unless they are changed; the original stays as it is. "Wöchentlich wiederholen" creates
 * up to four of them, one week apart.
 */
export default function EventCopy() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const profile = useApp((s) => s.profile);
  const createEvent = useApp((s) => s.createEvent);
  // Loaded fresh: the cached copy may lack the voucher code, which only the creator gets.
  const [loaded, setLoaded] = useState<{ id: string; attempt: number; event?: HyveEvent | null; error?: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Copies saved by a try that stopped half way (by date), so tapping again creates only the rest.
  const created = useRef<CreatedByDate>(new Map());

  useEffect(() => {
    if (!id) return;
    let active = true;
    fetchEvent(id).then(
      (event) => {
        if (active) setLoaded({ id, attempt, event });
      },
      () => {
        if (active) setLoaded({ id, attempt, error: true });
      },
    );
    return () => {
      active = false;
    };
  }, [id, attempt]);

  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/event/[id]', params: { id } }));
  const current = loaded?.id === id && loaded.attempt === attempt ? loaded : undefined;
  const event = current?.event;

  if (current?.error) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <LoadError title="Event konnte nicht geladen werden." onRetry={() => setAttempt((a) => a + 1)} style={{ marginTop: 48 }} />
      </View>
    );
  }

  if (event === undefined || !event || !profile || !canEditEvent(event, profile)) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        {event === undefined ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
        ) : (
          <Text style={styles.h2}>{event ? 'Nur wer das Event erstellt hat, kann es kopieren.' : 'Event nicht gefunden.'}</Text>
        )}
      </View>
    );
  }

  const company = profile.type === 'company';
  return (
    <EventForm
      key={event.id}
      initial={{ ...event, date: nextWeekSameDay(event.date) }}
      submitLabel="Event erstellen"
      notice={
        company
          ? `Kopie von „${event.title}“: Bilder, Preise und Deal sind übernommen. Prüfen Sie Datum und Zeit.`
          : `Kopie von „${event.title}“: Bilder, Preise und Deal sind übernommen. Prüf Datum und Zeit.`
      }
      onBack={back}
      repeatWeekly
      onSubmit={async (input, weeks) => {
        const ids = await createWeekly(
          weeklyDates(input.date, weeks),
          created.current,
          (date) => createEvent({ ...input, date, copyMediaFrom: event.id }),
          company,
        );
        router.replace({ pathname: '/event/[id]', params: { id: ids[0] } });
      }}
    />
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, paddingHorizontal: 16, gap: 24, backgroundColor: colors.white },
  h2: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
});
