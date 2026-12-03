import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { messageOf, type HyveEvent } from '@/api';
import { EventForm } from '@/components/EventForm';
import { LoadError } from '@/components/LoadError';
import { Copy, Trash } from '@/components/icons';
import { BackButton, Button } from '@/components/ui';
import { fetchEvent, useApp } from '@/store/app';
import { colors, fonts } from '@/theme';
import { canEditEvent } from '@/lib/editing';

/**
 * "Event bearbeiten": the Erstelle form filled with an own event, opened with the pencil on the
 * event page. "Event löschen" at the bottom asks once more before it deletes.
 */
export default function EventEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const profile = useApp((s) => s.profile);
  const updateEvent = useApp((s) => s.updateEvent);
  const deleteEvent = useApp((s) => s.deleteEvent);
  // Loaded fresh: the cached copy may lack the voucher code, which only the creator gets.
  const [loaded, setLoaded] = useState<{ id: string; attempt: number; event?: HyveEvent | null; error?: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const company = profile?.type === 'company';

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
          <Text style={styles.h2}>{event ? 'Nur wer das Event erstellt hat, kann es bearbeiten.' : 'Event nicht gefunden.'}</Text>
        )}
      </View>
    );
  }

  const remove = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteEvent(event.id);
      if (router.canDismiss()) router.dismissAll();
      router.replace(company && profile.organizerId ? '/profil' : '/karte');
    } catch (e) {
      setDeleteError(messageOf(e));
      setDeleting(false);
    }
  };

  const footer = (
    <View style={styles.danger}>
      <Button
        variant="outline"
        title="Als neues Event kopieren"
        icon={<Copy size={16} color={colors.text} />}
        onPress={() => router.push({ pathname: '/event-copy/[id]', params: { id: event.id } })}
      />
      {confirming ? (
        <>
          <Text style={styles.confirm}>
            {company
              ? 'Möchten Sie dieses Event wirklich löschen? Fotos, Deal und gesicherte Voucher werden mit gelöscht.'
              : 'Möchtest du dieses Event wirklich löschen? Fotos, Deal und gesicherte Voucher werden mit gelöscht.'}
          </Text>
          <Button title="Endgültig löschen" onPress={remove} loading={deleting} style={styles.deleteButton} />
          <Button variant="outline" title="Abbrechen" onPress={() => setConfirming(false)} />
        </>
      ) : (
        <Button
          variant="outline"
          title="Event löschen"
          icon={<Trash size={16} color="#D92D20" />}
          onPress={() => setConfirming(true)}
          style={styles.deleteOutline}
          textStyle={{ color: '#D92D20' }}
        />
      )}
      {deleteError ? (
        <Text style={styles.error} accessibilityRole="alert">
          {deleteError}
        </Text>
      ) : null}
    </View>
  );

  return (
    <EventForm
      key={event.id}
      initial={event}
      submitLabel="Änderungen speichern"
      onBack={back}
      footer={footer}
      onSubmit={async (input) => {
        await updateEvent(event.id, input);
        back();
      }}
    />
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, paddingHorizontal: 16, gap: 24, backgroundColor: colors.white },
  h2: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  danger: { marginTop: 28, gap: 12 },
  confirm: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text },
  deleteButton: { backgroundColor: '#D92D20' },
  deleteOutline: { borderColor: '#D92D20' },
  error: { fontFamily: fonts.regular, fontSize: 13, color: '#D92D20' },
});
