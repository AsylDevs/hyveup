import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { OrganizerEventCard } from '@/components/EventCards';
import { Check, Copy, Heart } from '@/components/icons';
import { BackButton, Button } from '@/components/ui';
import { formatDate, type HyveEvent } from '@/data/events';
import { savedLists, type SavedVoucher } from '@/lib/saved';
import { fetchEvent, useApp } from '@/store/app';
import { colors, fonts, radius } from '@/theme';

/**
 * "Gespeichert" (from Profil): the vouchers this person claimed, with their codes to show at the
 * door, and the events they saved with the heart in the feed. Both come with the account.
 */
export default function SavedScreen() {
  const liked = useApp((s) => s.liked);
  const claims = useApp((s) => s.claims);
  const hidden = useApp((s) => s.hidden);
  const blocked = useApp((s) => s.blocked);
  const events = useApp((s) => s.events);
  // Events that aren't in the loaded list (older ones, deep links): fetched by id. null = deleted.
  const [fetched, setFetched] = useState<Record<string, HyveEvent | null>>({});
  const [failed, setFailed] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);

  const known = useMemo(() => {
    const map: Record<string, HyveEvent | null> = { ...fetched };
    for (const e of events) map[e.id] = e;
    return map;
  }, [events, fetched]);

  const lists = useMemo(() => savedLists(known, liked, claims, hidden, blocked), [known, liked, claims, hidden, blocked]);
  const missing = lists.missing.filter((id) => !failed.includes(id));
  const missingKey = missing.join(',');

  useEffect(() => {
    if (!missingKey) return;
    let active = true;
    Promise.all(
      missingKey.split(',').map(async (id): Promise<[string, HyveEvent | null | 'failed']> => {
        try {
          return [id, await fetchEvent(id)];
        } catch {
          return [id, 'failed'];
        }
      }),
    ).then((results) => {
      if (!active) return;
      const loaded: Record<string, HyveEvent | null> = {};
      const errors: string[] = [];
      for (const [id, r] of results) {
        if (r === 'failed') errors.push(id);
        else loaded[id] = r;
      }
      setFetched((f) => ({ ...f, ...loaded }));
      if (errors.length) setFailed((list) => [...list, ...errors]);
    });
    return () => {
      active = false;
    };
  }, [missingKey, attempt]);

  const open = (id: string) => router.push({ pathname: '/event/[id]', params: { id } });
  const loading = missing.length > 0;
  const empty = !lists.events.length && !lists.vouchers.length && !loading && !failed.length;

  return (
    <SafeAreaView style={styles.root}>
      <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
        <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/profil'))} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} role="heading">
          Gespeichert
        </Text>
        <Text style={styles.muted}>Deine Voucher und die Events, die du mit dem Herz gespeichert hast.</Text>

        {empty ? (
          <View style={styles.emptyBox}>
            <Heart size={28} color={colors.textMuted} strokeWidth={1.8} />
            <Text style={[styles.muted, { textAlign: 'center' }]}>
              Du hast noch nichts gespeichert. Tippe in Entdecke auf das Herz, um ein Event für später zu merken.
            </Text>
            <Button variant="outline" compact title="Events entdecken" onPress={() => router.navigate('/entdecke')} />
          </View>
        ) : null}

        {failed.length ? (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Text style={styles.error}>
              {failed.length === 1 ? 'Ein Event konnte nicht geladen werden.' : `${failed.length} Events konnten nicht geladen werden.`}
            </Text>
            <Button
              variant="outline"
              compact
              title="Erneut versuchen"
              onPress={() => {
                setFailed([]);
                setAttempt((n) => n + 1);
              }}
            />
          </View>
        ) : null}

        {lists.vouchers.length ? (
          <Section title="Meine Voucher" hint="Zeig den Code an der Kasse oder am Einlass.">
            {lists.vouchers.map((v) => (
              <VoucherCard key={v.claim.eventId} voucher={v} onOpen={() => open(v.claim.eventId)} />
            ))}
          </Section>
        ) : null}

        {lists.events.length ? (
          <Section title="Gespeicherte Events">
            {lists.events.map((e) => (
              <OrganizerEventCard key={e.id} event={e} onPress={() => open(e.id)} />
            ))}
          </Section>
        ) : null}

        {loading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} accessibilityLabel="Wird geladen" /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading} role="heading">
        {title}
      </Text>
      {hint ? <Text style={[styles.muted, { fontSize: 13, marginBottom: 4 }]}>{hint}</Text> : null}
      <View style={{ gap: 12 }}>{children}</View>
    </View>
  );
}

/** A claimed voucher in the purple deal style of the event page; the code copies on tap. */
function VoucherCard({ voucher, onOpen }: { voucher: SavedVoucher; onOpen: () => void }) {
  const { claim, event } = voucher;
  const [copied, setCopied] = useState(false);
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityHint="Öffnet das Event" style={({ pressed }) => [styles.voucher, pressed && { opacity: 0.92 }]}>
      <Text style={styles.voucherEvent} numberOfLines={1}>
        {event ? event.title : 'Event'}
      </Text>
      <Text style={styles.voucherMeta} numberOfLines={1}>
        {event ? `${formatDate(event.date, 'short')} · ${event.start} Uhr · ${event.venue}` : 'Details konnten nicht geladen werden.'}
      </Text>
      {event?.deal ? <Text style={styles.voucherDeal}>{event.deal.title}</Text> : null}
      <View style={styles.dash} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Code ${claim.code} kopieren`}
        hitSlop={8}
        onPress={async () => {
          await Clipboard.setStringAsync(claim.code);
          setCopied(true);
        }}
        style={styles.codeRow}>
        <Text style={styles.code}>{claim.code}</Text>
        {copied ? <Check size={18} color={colors.white} /> : <Copy size={18} color={colors.white} />}
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  content: { padding: 32, gap: 12, paddingBottom: 48 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  emptyBox: { alignItems: 'center', gap: 16, marginTop: 40 },
  errorBox: { gap: 10, alignItems: 'flex-start', marginTop: 8 },
  error: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: '#D92D20' },
  section: { marginTop: 16, gap: 8 },
  heading: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  voucher: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 18, gap: 6 },
  voucherEvent: { fontFamily: fonts.semibold, fontSize: 18, color: colors.white },
  voucherMeta: { fontFamily: fonts.regular, fontSize: 13, color: colors.white, opacity: 0.9 },
  voucherDeal: { fontFamily: fonts.medium, fontSize: 14, color: colors.white },
  dash: { borderBottomWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.8)', marginVertical: 6 },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start' },
  code: { fontFamily: fonts.bold, fontSize: 20, letterSpacing: 1, color: colors.white },
});
