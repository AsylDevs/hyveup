import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { maxFontScale, Text, useLargeText } from '@/components/Text';
import { categoryIcons } from '@/components/categoryIcons';
import { Calendar, Clock, Copy, Eye, Heart, MapPin, PartyPopper, Ticket } from '@/components/icons';
import { Chip, DrinkIcon, Row } from '@/components/ui';
import { badgeDate, categoryLabel, formatDate, priceFrom, type CategoryId, type HyveEvent } from '@/data/events';
import { timeRange } from '@/lib/format';
import { isSample, SAMPLE_LABEL } from '@/lib/sample';
import type { CardStats } from '@/lib/stats';
import { colors, fonts, radius, shadow } from '@/theme';

/** Purple circle with the category icon, top-right on map and organizer event cards. */
export function CategoryBadge({ category, size = 30, style }: { category: CategoryId; size?: number; style?: StyleProp<ViewStyle> }) {
  const Icon = categoryIcons[category];
  return (
    <View
      accessibilityLabel={categoryLabel(category)}
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
        style,
      ]}>
      <Icon size={Math.round(size * 0.52)} color={colors.white} strokeWidth={1.8} />
    </View>
  );
}

/**
 * Small dark "Beispiel" pill on the photo of a sample event (see `isSample`), so nobody takes the
 * demo events for real ones. Renders nothing for real events.
 */
export function SampleTag({ event, style }: { event: Pick<HyveEvent, 'createdBy'>; style?: StyleProp<ViewStyle> }) {
  if (!isSample(event)) return null;
  return (
    <View style={[styles.sampleTag, style]} accessibilityLabel="Beispiel-Event">
      <Text style={styles.sampleTagText} maxFontSizeMultiplier={maxFontScale.tight}>
        {SAMPLE_LABEL}
      </Text>
    </View>
  );
}

type MetaProps = { color?: string; size?: number; /** inside a box of fixed height */ tight?: boolean };

function Meta({ icon, text, color = colors.text, size = 13, tight }: MetaProps & { icon: 'clock' | 'pin' | 'calendar'; text: string }) {
  const Icon = icon === 'clock' ? Clock : icon === 'pin' ? MapPin : Calendar;
  return (
    <Row gap={6}>
      <Icon size={size + 1} color={color} strokeWidth={1.8} />
      <Text style={[styles.meta, { color, fontSize: size }]} numberOfLines={1} maxFontSizeMultiplier={tight ? maxFontScale.tight : undefined}>
        {text}
      </Text>
    </Row>
  );
}

/** "25.01.2025 | 09:00 Uhr" with the thin divider used throughout the design. */
function DateTime({ event, color = colors.text, size = 13, tight }: MetaProps & { event: HyveEvent }) {
  const max = tight ? maxFontScale.tight : undefined;
  return (
    // With large system text the time moves to the next line instead of breaking "22:00 / Uhr".
    <Row gap={6} style={styles.wrap}>
      <Clock size={size + 1} color={color} strokeWidth={1.8} />
      <Text style={[styles.meta, { color, fontSize: size }]} maxFontSizeMultiplier={max}>
        {formatDate(event.date)}
      </Text>
      <View style={[styles.sep, { backgroundColor: color }]} />
      <Text style={[styles.meta, { color, fontSize: size }]} numberOfLines={1} maxFontSizeMultiplier={max}>
        {event.start} Uhr
      </Text>
    </Row>
  );
}

/** Card in the horizontal carousel at the bottom of the map. */
export function MapEventCard({ event, onPress, width }: { event: HyveEvent; onPress: () => void; width: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.mapCard, shadow(1), { width }]}>
      <Image source={event.images[0]} accessibilityLabel="" style={styles.mapCardImage} contentFit="cover" />
      <SampleTag event={event} style={{ top: 8, left: 8 }} />
      <View style={styles.mapCardBody}>
        <Text style={[styles.mapCardTitle, { paddingRight: 28 }]} numberOfLines={1} maxFontSizeMultiplier={maxFontScale.tight}>
          {event.title}
        </Text>
        <DateTime event={event} tight />
        <Meta icon="pin" text={event.city} tight />
      </View>
      <CategoryBadge category={event.category} size={28} style={styles.cornerBadge} />
    </Pressable>
  );
}

/** Light-grey event row on an organizer's profile ("Events"). */
/** Numbers shown on an own event's card (company profile). */
export type { CardStats };

/** "40× aufgerufen · 12× gespeichert · 3 Voucher": on own events only, the voucher count only when there is a deal. */
function StatsLine({ event, stats }: { event: HyveEvent; stats: CardStats }) {
  const voucherText = `${stats.vouchers} Voucher geholt`;
  return (
    <Row gap={12} style={{ flexWrap: 'wrap' }}>
      {stats.views !== undefined ? (
        <View style={styles.statItem} accessible accessibilityLabel={`${stats.views}-mal aufgerufen`}>
          <Eye size={13} color={colors.primary} strokeWidth={2} />
          <Text style={styles.stat}>{stats.views}× aufgerufen</Text>
        </View>
      ) : null}
      <View style={styles.statItem} accessible accessibilityLabel={`${stats.saves}-mal gespeichert`}>
        <Heart size={13} color={colors.primary} strokeWidth={2} />
        <Text style={styles.stat}>{stats.saves}× gespeichert</Text>
      </View>
      {event.deal ? (
        <View style={styles.statItem} accessible accessibilityLabel={voucherText}>
          <Ticket size={13} color={colors.primary} strokeWidth={2} />
          <Text style={styles.stat}>{voucherText}</Text>
        </View>
      ) : null}
    </Row>
  );
}

export function OrganizerEventCard({
  event,
  onPress,
  stats,
  onCopy,
}: {
  event: HyveEvent;
  onPress: () => void;
  stats?: CardStats;
  /** Own events: a copy button in the card's bottom-right corner ("Als neues Event kopieren"). */
  onCopy?: () => void;
}) {
  const large = useLargeText();
  const card = (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.orgCard, pressed && { opacity: 0.85 }]}>
      <Image source={event.images[0]} accessibilityLabel="" style={styles.orgCardImage} contentFit="cover" />
      <SampleTag event={event} style={{ top: 16, left: 16 }} />
      <View style={[styles.orgCardBody, onCopy && { paddingRight: 34 }]}>
        <Text style={[styles.orgCardTitle, { paddingRight: onCopy ? 0 : 30 }]} numberOfLines={large ? 2 : 1} maxFontSizeMultiplier={maxFontScale.heading}>
          {event.title}
        </Text>
        <DateTime event={event} size={12} />
        <Meta icon="pin" text={event.address} size={12} />
        {stats ? <StatsLine event={event} stats={stats} /> : null}
      </View>
      <CategoryBadge category={event.category} size={28} style={styles.cornerBadge} />
    </Pressable>
  );
  if (!onCopy) return card;
  // A sibling of the card, not inside it: a button within a button is unreachable for screen readers.
  return (
    <View>
      {card}
      <Pressable
        onPress={onCopy}
        accessibilityRole="button"
        accessibilityLabel={`„${event.title}“ als neues Event kopieren`}
        hitSlop={6}
        style={({ pressed }) => [styles.copyButton, pressed && { opacity: 0.7 }]}>
        <Copy size={15} color={colors.primary} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

/** Tile in the "Heute" carousel of the list view. */
export function TodayTile({ event, onPress, style }: { event: HyveEvent; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const large = useLargeText();
  const b = badgeDate(event.date);
  const price = priceFrom(event);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.tile, style]}>
      <View>
        <Image source={event.images[0]} accessibilityLabel="" style={styles.tileImage} contentFit="cover" />
        <SampleTag event={event} style={{ top: 8, left: 8 }} />
        <View style={styles.badge}>
          <Text style={styles.badgeDay} maxFontSizeMultiplier={maxFontScale.tight}>{b.day}</Text>
          <Text style={styles.badgeMonth} maxFontSizeMultiplier={maxFontScale.tight}>{b.month}</Text>
        </View>
      </View>
      <View style={styles.tileBody}>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          <Chip tone="tag" label={categoryLabel(event.category)} />
          {event.deal ? <Chip tone="tag" label={event.deal.title} /> : null}
          {price ? <Chip tone="tag" label={price} icon={<Ticket size={12} color={colors.text} />} /> : null}
        </Row>
        <Text style={styles.tileTitle} numberOfLines={large ? 2 : 1}>
          {event.title}
        </Text>
        <Meta icon="pin" text={event.venue} size={12} />
        <Meta icon="clock" text={`${event.start} Uhr`} size={12} />
      </View>
    </Pressable>
  );
}

/** Row in the "Popular" list. */
export function PopularRow({ event, onPress }: { event: HyveEvent; onPress: () => void }) {
  const large = useLargeText();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.row}>
      <Image source={event.images[0]} accessibilityLabel="" style={styles.rowImage} contentFit="cover" />
      <SampleTag event={event} style={{ top: 16, left: 16 }} />
      <View style={{ flex: 1, gap: 8 }}>
        <DateTime event={event} size={12} />
        <Text style={styles.rowTitle} numberOfLines={large ? 2 : 1}>
          {event.title}
        </Text>
      </View>
    </Pressable>
  );
}

/** Purple "Event of the day" banner. */
export function EventOfTheDay({ event, onPress }: { event: HyveEvent; onPress: () => void }) {
  // A banner with three narrow columns: its text grows only a little (the event page has it all).
  const max = maxFontScale.tight;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.eotd}>
      <Image source={event.images[0]} accessibilityLabel="" style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient
        colors={['rgba(98,12,246,0.95)', 'rgba(98,12,246,0.75)', 'rgba(98,12,246,0.25)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <SampleTag event={event} style={{ top: 10, right: 10 }} />
      <View style={styles.eotdLead}>
        <PartyPopper size={30} color={colors.white} strokeWidth={1.6} />
        <Text style={styles.eotdKicker} maxFontSizeMultiplier={max}>Event of{'\n'}the day</Text>
      </View>
      <View style={{ flex: 1.2, gap: 4 }}>
        <Text style={styles.eotdTitle} numberOfLines={1} maxFontSizeMultiplier={max}>
          {event.title}
        </Text>
        <Text style={styles.eotdTagline} numberOfLines={3} maxFontSizeMultiplier={max}>
          {event.tagline}
        </Text>
      </View>
      <View style={{ flex: 1.3, gap: 6 }}>
        <Meta icon="calendar" text={formatDate(event.date)} color={colors.white} size={12} tight />
        <Meta icon="clock" text={timeRange(event.start, event.end)} color={colors.white} size={12} tight />
        <Meta icon="pin" text={event.venue} color={colors.white} size={12} tight />
      </View>
    </Pressable>
  );
}

/** Purple pill showing the event's deal, e.g. "Freigetränk". */
export function DealPill({ title, onPress }: { title: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.dealPill}>
      <DrinkIcon size={16} />
      <Text style={styles.dealPillText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  meta: { fontFamily: fonts.regular, color: colors.text, flexShrink: 1 },
  sampleTag: {
    position: 'absolute',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(12, 12, 12, 0.78)',
  },
  sampleTagText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.white, letterSpacing: 0.2 },
  wrap: { flexWrap: 'wrap', rowGap: 2 },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' },
  stat: { fontFamily: fonts.medium, fontSize: 12, color: colors.primary, flexShrink: 1 },
  cornerBadge: { position: 'absolute', top: 10, right: 10 },
  copyButton: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgCard: {
    backgroundColor: '#F4F4F4',
    borderRadius: radius.md,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  orgCardImage: { width: 112, height: 92, borderRadius: 10 },
  orgCardBody: { flex: 1, gap: 8 },
  orgCardTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  sep: { width: 1, height: 12, opacity: 0.8 },
  mapCard: {
    height: 126,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  mapCardImage: { width: 152, height: '100%' },
  mapCardBody: { flex: 1, paddingHorizontal: 14, justifyContent: 'center', gap: 8 },
  mapCardTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  tile: { width: 252, borderRadius: radius.md, backgroundColor: colors.white, overflow: 'hidden', paddingBottom: 14 },
  tileImage: { width: '100%', height: 124, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 36,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDay: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white, lineHeight: 14 },
  badgeMonth: { fontFamily: fonts.regular, fontSize: 10, color: colors.white, lineHeight: 12 },
  tileBody: { paddingHorizontal: 12, paddingTop: 12, gap: 6 },
  tileTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.text, marginTop: 4 },
  row: {
    marginHorizontal: 16,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  rowImage: { width: 108, height: 84, borderRadius: 10 },
  rowTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  eotd: {
    minHeight: 148,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
    overflow: 'hidden',
  },
  eotdLead: { flex: 1, gap: 8 },
  eotdKicker: { fontFamily: fonts.bold, fontSize: 18, color: colors.white, lineHeight: 21 },
  eotdTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.white },
  eotdTagline: { fontFamily: fonts.regular, fontSize: 10, color: colors.white, lineHeight: 13 },
  dealPill: {
    minHeight: 32,
    borderRadius: 16,
    paddingHorizontal: 14,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dealPillText: { fontFamily: fonts.medium, fontSize: 13, color: colors.white },
});
