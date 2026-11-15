import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { OrganizerEventCard, type CardStats } from '@/components/EventCards';
import { CircleCheck, Flag, Pencil } from '@/components/icons';
import { LoadError } from '@/components/LoadError';
import { BackButton, Button } from '@/components/ui';
import type { HyveEvent, Organizer } from '@/data/events';
import { colors, fonts } from '@/theme';

function initials(name: string) {
  const words = name
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-z0-9ÄÖÜäöüß]/g, ''))
    .filter(Boolean);
  return (words.slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();
}

/**
 * Round organizer logo (or profile picture); falls back to neon initials on a dark disc when there
 * is none.
 */
export function OrgAvatar({ name, logo, size = 42, label = `Logo ${name}` }: { name: string; logo?: ImageSourcePropType; size?: number; label?: string }) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  if (logo) {
    return <Image source={logo} accessibilityLabel={label} style={[round, styles.logo]} contentFit="cover" transition={150} />;
  }
  const text = size >= 40 ? initials(name) : initials(name).slice(0, 1);
  return (
    <View accessibilityLabel={label} style={[styles.avatar, round, { borderWidth: size >= 80 ? 3 : 2 }]}>
      <Text style={[styles.avatarText, { fontSize: Math.round(size * (text.length > 1 ? 0.34 : 0.44)) }]}>{text}</Text>
    </View>
  );
}

/** Purple check shown next to verified organizers. */
export function VerifiedBadge({ size = 22 }: { size?: number }) {
  return (
    <View accessibilityRole="image" accessibilityLabel="Verifiziert">
      <CircleCheck size={size} color={colors.primary} strokeWidth={2} />
    </View>
  );
}

function ContactLine({ text, onPress }: { text: string; onPress?: () => void }) {
  return (
    <Text onPress={onPress} suppressHighlighting style={styles.contactText}>
      {text}
    </Text>
  );
}

type Props = {
  organizer: Organizer;
  events: HyveEvent[];
  onBack: () => void;
  /** Shows the pencil (own company profile). */
  onEdit?: () => void;
  /** Shows the flag ("Melden") on other organizers' profiles. */
  onReport?: () => void;
  /** Rendered under the events, e.g. Datenschutz / Impressum / Logout on the own profile. */
  footer?: ReactNode;
  /** Shown instead of the list when the organizer has no events yet. */
  empty?: { text: string; action?: string; onAction?: () => void };
  bottomSpace?: number;
  /** The events are still loading: a spinner instead of the list or `empty`. */
  loading?: boolean;
  /** The events couldn't be loaded: the message with "Erneut versuchen" instead of the list or `empty`. */
  onRetry?: () => void;
  /** Own profile: saves and vouchers per event id, shown on the cards and summed up above them. */
  stats?: Record<string, CardStats>;
  /** Own profile: copy an event as a new one; shown on the cards `canCopy` allows (the creator's). */
  onCopy?: (event: HyveEvent) => void;
  canCopy?: (event: HyveEvent) => boolean;
};

/** Totals over the listed events (the ones with numbers). */
export function sumStats(events: HyveEvent[], stats: Record<string, CardStats>) {
  let saves = 0;
  let vouchers = 0;
  let savesWeek = 0;
  let vouchersWeek = 0;
  let withDeal = false;
  for (const e of events) {
    const s = stats[e.id];
    if (!s) continue;
    saves += s.saves;
    vouchers += s.vouchers;
    savesWeek += s.savesWeek ?? 0;
    vouchersWeek += s.vouchersWeek ?? 0;
    withDeal ||= !!e.deal;
  }
  return { saves, vouchers, savesWeek, vouchersWeek, withDeal };
}

/** The lines above an own profile's events: the totals, then the last 7 days ("Sie" for companies). */
export function statsText({ saves, vouchers, savesWeek, vouchersWeek, withDeal }: ReturnType<typeof sumStats>) {
  const deal = (n: number) => (withDeal ? ` und ${n} Voucher geholt` : '');
  return [`Ihre Events wurden ${saves}× gespeichert${deal(vouchers)}.`, `Letzte 7 Tage: ${savesWeek}× gespeichert${deal(vouchersWeek)}.`];
}

/** Organizer ("Club N!") profile: logo, name with verified check, contact lines and the organizer's events. */
export function OrganizerProfile({ organizer, events, onBack, onEdit, onReport, footer, empty, bottomSpace = 32, stats, loading, onRetry, onCopy, canCopy }: Props) {
  const totals = stats ? sumStats(events, stats) : null;
  const open = (id: string) => router.push({ pathname: '/event/[id]', params: { id } });
  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: bottomSpace, flexGrow: 1 }}>
        <View style={styles.top}>
          <BackButton onPress={onBack} />
          {onEdit ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Profil bearbeiten" hitSlop={10} onPress={onEdit}>
              <Pencil size={22} color={colors.text} strokeWidth={1.8} />
            </Pressable>
          ) : onReport ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Veranstalter melden" hitSlop={10} onPress={onReport}>
              <Flag size={22} color={colors.text} strokeWidth={1.8} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.header}>
          <OrgAvatar name={organizer.name} logo={organizer.logo} size={106} />
          <View style={styles.info}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={2}>
                {organizer.name}
              </Text>
              {organizer.verified ? <VerifiedBadge /> : null}
            </View>
            {/* Street and town on separate lines, as in the Figma frame. */}
            {organizer.address?.split(/,\s*/).map((line, i, all) => (
              <ContactLine key={line} text={i < all.length - 1 ? `${line},` : line} />
            ))}
            {organizer.phone ? (
              <ContactLine text={organizer.phone} onPress={() => Linking.openURL(`tel:${organizer.phone!.replace(/[^\d+]/g, '')}`)} />
            ) : null}
            {organizer.email ? <ContactLine text={organizer.email} onPress={() => Linking.openURL(`mailto:${organizer.email}`)} /> : null}
          </View>
        </View>

        <View style={styles.events}>
          <Text style={styles.section}>Events</Text>
          {totals && events.length > 0 ? (
            <Text style={styles.totals}>{statsText(totals).join('\n')}</Text>
          ) : null}
          {events.map((e) => (
            <OrganizerEventCard
              key={e.id}
              event={e}
              onPress={() => open(e.id)}
              stats={stats?.[e.id]}
              onCopy={onCopy && (canCopy?.(e) ?? true) ? () => onCopy(e) : undefined}
            />
          ))}
          {onRetry ? (
            <LoadError title="Ihre Events konnten nicht geladen werden." text="Prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal." onRetry={onRetry} style={styles.empty} />
          ) : loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />
          ) : events.length === 0 && empty ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>{empty.text}</Text>
              {empty.action ? <Button compact title={empty.action} onPress={empty.onAction} style={{ alignSelf: 'center' }} /> : null}
            </View>
          ) : null}
        </View>

        {footer}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginTop: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 22, paddingHorizontal: 32, marginTop: 4 },
  avatar: { backgroundColor: '#1A1033', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bold, color: '#FF4FA3', letterSpacing: 0.5 },
  logo: { backgroundColor: '#14101F' },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  name: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36, color: colors.text, flexShrink: 1 },
  contactText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.text },
  events: { paddingHorizontal: 24, marginTop: 40, gap: 12 },
  section: { fontFamily: fonts.semibold, fontSize: 18, color: colors.text, marginBottom: 4 },
  totals: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textMuted, marginTop: -8, marginBottom: 4 },
  empty: { backgroundColor: '#F4F4F4', borderRadius: 12, paddingVertical: 24, paddingHorizontal: 20, gap: 14 },
  emptyText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
});
