import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { api, messageOf } from '@/api';
import { EyeOff } from '@/components/icons';
import { BackButton, Button } from '@/components/ui';
import { formatDate } from '@/data/events';
import { withTimeout } from '@/lib/withTimeout';
import { EVENTS_TIMEOUT_MS, fetchEvent, useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

type Entry = { id: string; title: string; detail?: string };

/**
 * "Ausgeblendet & blockiert" (from Profil): the events this person hid and the organizers they
 * blocked after "Melden", each with a button to undo it. Saved with the account.
 */
export default function HiddenScreen() {
  const company = useApp((s) => s.profile?.type === 'company');
  const hidden = useApp((s) => s.hidden);
  const blocked = useApp((s) => s.blocked);
  const setHidden = useApp((s) => s.setHidden);
  const setBlocked = useApp((s) => s.setBlocked);
  const events = useApp((s) => s.events);
  const [fetched, setFetched] = useState<Record<string, Entry | null>>({});
  const [error, setError] = useState<string | null>(null);

  const eventIds = useMemo(() => Object.keys(hidden), [hidden]);
  const organizerIds = useMemo(() => Object.keys(blocked), [blocked]);

  // Names from the loaded events where possible; the rest from the backend.
  const known = useMemo(() => {
    const map: Record<string, Entry> = {};
    for (const e of events) {
      map[`event:${e.id}`] = { id: e.id, title: e.title, detail: `${formatDate(e.date, 'short')} · ${e.venue}` };
      map[`organizer:${e.organizer.id}`] ??= { id: e.organizer.id, title: e.organizer.name };
    }
    return map;
  }, [events]);

  useEffect(() => {
    const missing = [
      ...eventIds.map((id) => `event:${id}`),
      ...organizerIds.map((id) => `organizer:${id}`),
    ].filter((key) => !known[key] && !(key in fetched));
    if (!missing.length) return;
    let active = true;
    Promise.all(
      missing.map(async (key): Promise<[string, Entry | null]> => {
        const id = key.slice(key.indexOf(':') + 1);
        try {
          if (key.startsWith('event:')) {
            const e = await fetchEvent(id);
            return [key, e ? { id, title: e.title, detail: `${formatDate(e.date, 'short')} · ${e.venue}` } : null];
          }
          const o = await withTimeout(api.organizers.get(id), EVENTS_TIMEOUT_MS);
          return [key, o ? { id, title: o.name } : null];
        } catch {
          // Offline or the backend failed: not "deleted"; the entry can still be undone.
          const title = key.startsWith('event:') ? 'Ausgeblendetes Event' : 'Blockierter Veranstalter';
          return [key, { id, title, detail: 'Name konnte gerade nicht geladen werden.' }];
        }
      }),
    ).then((list) => {
      if (active) setFetched((f) => ({ ...f, ...Object.fromEntries(list) }));
    });
    return () => {
      active = false;
    };
  }, [eventIds, organizerIds, known, fetched]);

  const entry = (type: 'event' | 'organizer', id: string): Entry | undefined => {
    const key = `${type}:${id}`;
    if (known[key]) return known[key];
    if (!(key in fetched)) return undefined;
    // Deleted in the meantime: still listed, so it can be removed from the list.
    return fetched[key] ?? { id, title: type === 'event' ? 'Event nicht mehr verfügbar' : 'Veranstalter nicht mehr verfügbar' };
  };

  const undo = (action: Promise<void>) => {
    setError(null);
    action.catch((e: unknown) => setError(messageOf(e)));
  };

  const empty = !eventIds.length && !organizerIds.length;

  return (
    <SafeAreaView style={styles.root}>
      <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
        <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/profil'))} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} role="heading">
          Ausgeblendet & blockiert
        </Text>
        <Text style={styles.muted}>
          {company
            ? 'Events, die Sie ausgeblendet haben, und Veranstalter, die Sie blockiert haben. Sie sehen sie in der App nicht mehr.'
            : 'Events, die du ausgeblendet hast, und Veranstalter, die du blockiert hast. Du siehst sie in der App nicht mehr.'}
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {empty ? (
          <View style={styles.emptyBox}>
            <EyeOff size={28} color={colors.textMuted} strokeWidth={1.8} />
            <Text style={styles.muted}>
              {company ? 'Sie haben nichts ausgeblendet oder blockiert.' : 'Du hast nichts ausgeblendet oder blockiert.'}
            </Text>
          </View>
        ) : null}

        {organizerIds.length ? (
          <Section title="Blockierte Veranstalter">
            {organizerIds.map((id) => (
              <Item key={id} entry={entry('organizer', id)} action="Blockierung aufheben" onPress={() => undo(setBlocked(id, false))} />
            ))}
          </Section>
        ) : null}

        {eventIds.length ? (
          <Section title="Ausgeblendete Events">
            {eventIds.map((id) => (
              <Item key={id} entry={entry('event', id)} action="Wieder anzeigen" onPress={() => undo(setHidden(id, false))} />
            ))}
          </Section>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading} role="heading">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Item({ entry, action, onPress }: { entry: Entry | undefined; action: string; onPress: () => void }) {
  return (
    <View style={styles.item}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.itemTitle} numberOfLines={2}>
          {entry?.title ?? '…'}
        </Text>
        {entry?.detail ? <Text style={styles.itemDetail}>{entry.detail}</Text> : null}
      </View>
      <Button variant="outline" compact title={action} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 32, gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'left' },
  error: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: '#D92D20' },
  emptyBox: { alignItems: 'center', gap: 12, marginTop: 40 },
  section: { marginTop: 16 },
  heading: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text, marginBottom: 4 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  itemTitle: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  itemDetail: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
});
