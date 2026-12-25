import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { messageOf } from '@/api';
import { BottomSheet } from '@/components/BottomSheet';
import { LoadError } from '@/components/LoadError';
import { MiniMap } from '@/components/MiniMap';
import { OrgAvatar, VerifiedBadge } from '@/components/Organizer';
import { ReportSheet } from '@/components/ReportSheet';
import { askToSignIn } from '@/components/SignInPrompt';
import { Calendar, CalendarPlus, Check, Clock, Copy, ExternalLink, EyeOff, Flag, Info, Link2, Lock, MapPin, Pencil, Share2, type LucideIcon } from '@/components/icons';
import { BackButton, Button, DrinkIcon, IconButton, Row } from '@/components/ui';
import { formatDate, getOrganizer, type HyveEvent } from '@/data/events';
import { addToCalendar } from '@/lib/addToCalendar';
import { timeRange } from '@/lib/format';
import { isSample, sampleTexts } from '@/lib/sample';
import { eventLink, eventShareText } from '@/lib/share';
import { hasEnded } from '@/lib/upcoming';
import { isOpenableWebsite, websiteLabel } from '@/lib/website';
import { useApp, useCountView, useEvent } from '@/store/app';
import { colors, fonts, radius } from '@/theme';
import { canEditEvent } from '@/lib/editing';

/** Event page from the final Figma frame: photo carousel, stacked facts, organizer, Informationen, Preis, Deal, Location. */
export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { event, error, retry } = useEvent(id);
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, 480);
  const [page, setPage] = useState(0);
  const [dealOpen, setDealOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const blockedOrg = useApp((s) => !!event && !!s.blocked[event.organizer.id]);
  const hidden = useApp((s) => !!event && !!s.hidden[event.id]) || blockedOrg;
  const own = useApp((s) => !!event && !!s.profile && (s.profile.organizerId === event.organizer.id || `user:${s.profile.id}` === event.organizer.id));
  const created = useApp((s) => canEditEvent(event, s.profile));
  const setHidden = useApp((s) => s.setHidden);
  const setBlocked = useApp((s) => s.setBlocked);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/karte'));
  useCountView(event);

  if (error) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <LoadError title="Event konnte nicht geladen werden." onRetry={retry} style={{ marginTop: 48 }} />
      </View>
    );
  }

  if (event === undefined) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 48 }} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <Text style={styles.h2}>Event nicht gefunden.</Text>
      </View>
    );
  }

  const organizer = getOrganizer(event.organizer.id) ?? event.organizer;
  const link = eventLink(event);

  // Hidden after "Melden" (or the organizer is blocked): say so instead of showing the content.
  if (hidden && !reportOpen) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={back} />
        <View style={styles.hiddenBox}>
          <EyeOff size={28} color={colors.textMuted} strokeWidth={1.8} />
          <Text style={styles.h2}>{blockedOrg ? `Du hast ${organizer.name} blockiert.` : 'Du hast dieses Event ausgeblendet.'}</Text>
          <Button
            variant="outline"
            title={blockedOrg ? 'Blockierung aufheben' : 'Wieder anzeigen'}
            onPress={() => void (blockedOrg ? setBlocked(event.organizer.id, false) : setHidden(event.id, false)).catch(() => {})}
            style={{ alignSelf: 'stretch' }}
          />
        </View>
      </View>
    );
  }

  const share = async () => {
    try {
      await Share.share({ message: eventShareText(event) });
    } catch {
      // Not supported in every browser.
    }
  };

  const copyLink = async () => {
    await Clipboard.setStringAsync(link);
    setCopied(true);
  };

  const openMaps = () => {
    const q = encodeURIComponent(event.address);
    const url =
      Platform.OS === 'ios' ? `maps:0,0?q=${q}` : Platform.OS === 'android' ? `geo:0,0?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
    Linking.openURL(url).catch(() => {});
  };

  // The "Feed" picture joins the gallery after the cover (a feed video only plays in Entdecke).
  const gallery = event.feed?.kind === 'image' ? [...event.images, event.feed.source] : event.images;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / width));

  return (
    <View style={styles.root}>
      {/* First in the order for keyboard and screen readers; zIndex keeps it on top of the content. */}
      <View style={[styles.topBar, { top: insets.top + 12 }]} pointerEvents="box-none">
        <BackButton tone="white" onPress={back} />
        <Row gap={12}>
          <IconButton icon={copied ? Check : Link2} tone="white" label={copied ? 'Link kopiert' : 'Link kopieren'} onPress={copyLink} />
          <IconButton icon={Share2} tone="white" label="Teilen" onPress={share} />
          {created ? (
            <IconButton icon={Pencil} tone="white" label="Event bearbeiten" onPress={() => router.push({ pathname: '/event-edit/[id]', params: { id: event.id } })} />
          ) : own ? null : (
            <IconButton icon={Flag} tone="white" label="Melden" onPress={() => setReportOpen(true)} />
          )}
        </Row>
      </View>
      <FlatList
        data={[0]}
        keyExtractor={() => 'content'}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        renderItem={() => (
          <>
            <View style={{ height: 300 }}>
              <FlatList
                data={gallery}
                horizontal
                focusable
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={onScroll}
                keyExtractor={(_, i) => String(i)}
                renderItem={({ item, index }) => (
                  <Image source={item} accessibilityLabel={`${event.title}, Bild ${index + 1} von ${gallery.length}`} style={{ width, height: 300 }} contentFit="cover" />
                )}
              />
              {gallery.length > 1 ? (
                <View style={styles.dots}>
                  {gallery.map((_, i) => (
                    <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.sheet}>
              <Text style={styles.title}>{event.title}</Text>
              <View style={styles.facts}>
                <Fact icon={Calendar} text={formatDate(event.date)} />
                <Fact icon={MapPin} text={event.city} />
                <Fact icon={Clock} text={timeRange(event.start, event.end)} strong />
              </View>
              {hasEnded(event) ? null : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`„${event.title}“ in den Kalender eintragen`}
                  onPress={() => void addToCalendar(event).catch(() => {})}
                  style={({ pressed }) => [styles.website, styles.calendar, pressed && { opacity: 0.8 }]}>
                  <CalendarPlus size={18} color={colors.primary} strokeWidth={2} />
                  <Text style={styles.websiteText}>In Kalender eintragen</Text>
                </Pressable>
              )}

              {isSample(event) ? (
                <View style={styles.sample} accessible accessibilityLabel={`${sampleTexts.title}. ${sampleTexts.body}`}>
                  <Info size={18} color={colors.primary} strokeWidth={2} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.sampleTitle}>{sampleTexts.title}</Text>
                    <Text style={styles.sampleBody}>{sampleTexts.body}</Text>
                  </View>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Veranstalter ${organizer.name}`}
                onPress={() => router.push({ pathname: '/organizer/[id]', params: { id: organizer.id } })}
                style={({ pressed }) => [styles.organizer, pressed && { opacity: 0.8 }]}>
                <OrgAvatar name={organizer.name} logo={organizer.logo} size={44} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Row gap={6}>
                    <Text style={styles.orgName} numberOfLines={1}>
                      {organizer.name}
                    </Text>
                    {organizer.verified ? <VerifiedBadge size={16} /> : null}
                  </Row>
                  <Text style={styles.orgRole}>Organizer</Text>
                </View>
              </Pressable>

              <Section label="Informationen">
                <Text style={styles.body}>{event.description}</Text>
              </Section>

              <Section label="Preis">
                {event.prices.map((p) => (
                  <Text key={p.label} style={styles.body}>
                    {p.label}: {p.amount === 0 ? 'Gratis' : `${p.amount} €`}
                  </Text>
                ))}
                {event.prices.length === 0 ? (
                  <Text style={styles.body}>{isOpenableWebsite(event.website) ? 'Infos zum Preis auf der Website' : 'Keine Angabe'}</Text>
                ) : null}
              </Section>

              {isOpenableWebsite(event.website) ? (
                <Section label="Website">
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`Website öffnen: ${websiteLabel(event.website)}`}
                    onPress={() => Linking.openURL(event.website!).catch(() => {})}
                    style={({ pressed }) => [styles.website, pressed && { opacity: 0.8 }]}>
                    <ExternalLink size={18} color={colors.primary} strokeWidth={2} />
                    <Text style={styles.websiteText} numberOfLines={1}>
                      {websiteLabel(event.website)}
                    </Text>
                  </Pressable>
                </Section>
              ) : null}

              {event.deal ? (
                <Section label="Deal">
                  <DealCard event={event} onPress={() => setDealOpen(true)} />
                </Section>
              ) : null}

              <Section label="Location">
                <Row gap={6}>
                  <MapPin size={16} color={colors.text} strokeWidth={1.8} />
                  <Text style={[styles.body, { flexShrink: 1 }]}>{event.address}</Text>
                </Row>
                <Pressable onPress={openMaps} accessibilityRole="link" accessibilityLabel="In Karten öffnen" style={{ marginTop: 12 }}>
                  <MiniMap coordinate={event.coordinate} />
                </Pressable>
              </Section>
            </View>
          </>
        )}
      />


      <ReportSheet
        target={{ kind: 'event', id: event.id, name: event.title, link }}
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        onHidden={back}
      />

      {event.deal ? <DealSheet event={event} visible={dealOpen} onClose={() => setDealOpen(false)} /> : null}
    </View>
  );
}

function Fact({ icon: Icon, text, strong }: { icon: LucideIcon; text: string; strong?: boolean }) {
  return (
    <Row gap={10}>
      <Icon size={18} color={colors.text} strokeWidth={1.8} />
      <Text style={[styles.fact, strong && { fontFamily: fonts.semibold }]}>{text}</Text>
    </Row>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{label}</Text>
      {children}
    </View>
  );
}

/**
 * The voucher code, once the person may see it: after "Voucher sichern", or for the event's creator
 * (the backend only sends the code to them).
 */
function useDealCode(event: HyveEvent): string | undefined {
  const claimed = useApp((s) => s.claims[event.id]?.code);
  return claimed || event.deal?.code || undefined;
}

function DealCard({ event, onPress }: { event: HyveEvent; onPress: () => void }) {
  const deal = event.deal!;
  const code = useDealCode(event);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityHint="Öffnet den Voucher" style={({ pressed }) => [styles.deal, pressed && { opacity: 0.92 }]}>
      <Row gap={10}>
        <DrinkIcon size={26} />
        <Text style={styles.dealTitle}>{deal.title}</Text>
      </Row>
      <Text style={styles.dealText}>{deal.description}</Text>
      <View style={styles.dash} />
      <Text style={styles.dealCode}>{code ? `Code: ${code}` : 'Tippe hier und sichere dir den Code'}</Text>
      <Text style={styles.dealTerms}>{deal.terms}</Text>
    </Pressable>
  );
}

/** Voucher sheet shown when the deal is tapped. */
function DealSheet({ event, visible, onClose }: { event: HyveEvent; visible: boolean; onClose: () => void }) {
  const deal = event.deal!;
  const claimed = useApp((s) => !!s.claims[event.id]);
  const code = useDealCode(event);
  const claimDeal = useApp((s) => s.claimDeal);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const claim = async () => {
    // Vouchers belong to an account: log in first, then come back here.
    if (!useApp.getState().profile) {
      onClose();
      askToSignIn('voucher');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await claimDeal(event.id);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={{ paddingHorizontal: 24, paddingBottom: 8, alignItems: 'center' }}>
        <View style={styles.voucherIcon}>
          <DrinkIcon size={34} />
        </View>
        <Text style={[styles.title, { fontSize: 24, marginTop: 16 }]}>{deal.title}</Text>
        <Text style={[styles.muted, { textAlign: 'center', marginTop: 6 }]}>{deal.description}</Text>

        {code ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Code kopieren"
            onPress={async () => {
              await Clipboard.setStringAsync(code);
              setCopied(true);
            }}
            style={styles.codeBox}>
            <Text style={styles.codeText}>{code}</Text>
            {copied ? <Check size={20} color={colors.primary} /> : <Copy size={20} color={colors.primary} />}
          </Pressable>
        ) : (
          <View style={styles.codeBox} accessibilityLabel="Den Code siehst du, sobald du den Voucher gesichert hast">
            <Lock size={18} color={colors.primary} />
            <Text style={styles.codeHidden}>Code nach dem Sichern</Text>
          </View>
        )}
        <Text style={[styles.muted, { fontSize: 12, textAlign: 'center' }]}>{deal.terms}</Text>
        {isSample(event) ? <Text style={styles.sampleDeal}>{sampleTexts.deal}</Text> : null}

        <Button
          title={claimed ? 'Voucher gesichert ✓' : 'Voucher sichern'}
          disabled={claimed}
          loading={busy}
          onPress={claim}
          style={{ alignSelf: 'stretch', marginTop: 24 }}
        />
        {error ? (
          <Text style={styles.claimError} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        <Button variant="ghost" title="Schließen" onPress={onClose} style={{ alignSelf: 'stretch' }} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  missing: { flex: 1, paddingHorizontal: 16, gap: 24, backgroundColor: colors.white },
  website: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 4 },
  calendar: { marginTop: 12 },
  websiteText: { fontFamily: fonts.medium, fontSize: 15, color: colors.primary, textDecorationLine: 'underline', flexShrink: 1 },
  sample: {
    marginTop: 18,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  sampleTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  sampleBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.text },
  sampleDeal: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: colors.primary, textAlign: 'center', marginTop: 8 },
  claimError: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: '#D92D20', textAlign: 'center', marginTop: 10 },
  h2: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  hiddenBox: { marginTop: 48, alignItems: 'center', gap: 16, paddingHorizontal: 16 },
  topBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', zIndex: 1 },
  dots: { position: 'absolute', bottom: 46, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.white },
  dotActive: { width: 24, backgroundColor: colors.primary },
  sheet: {
    marginTop: -28,
    marginHorizontal: 12,
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 26,
  },
  title: { fontFamily: fonts.bold, fontSize: 30, color: colors.text, letterSpacing: -0.4 },
  facts: { gap: 10, marginTop: 14 },
  fact: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  organizer: {
    marginTop: 22,
    backgroundColor: '#F4F4F4',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  orgName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text, flexShrink: 1 },
  orgRole: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  section: { marginTop: 28 },
  sectionLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted, marginBottom: 10 },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 24, color: colors.textMuted },
  deal: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 20, gap: 10 },
  dealTitle: { fontFamily: fonts.semibold, fontSize: 24, color: colors.white },
  dealText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.white },
  dash: { borderBottomWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.8)', marginVertical: 6 },
  dealCode: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  dealTerms: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, color: colors.white },
  voucherIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  codeBox: {
    marginTop: 22,
    marginBottom: 14,
    alignSelf: 'stretch',
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  codeText: { fontFamily: fonts.bold, fontSize: 20, color: colors.primary, letterSpacing: 1 },
  codeHidden: { fontFamily: fonts.semibold, fontSize: 16, color: colors.primary },
});
