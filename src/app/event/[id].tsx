import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Calendar, Check, Clock, Copy, Link2, MapPin, Share2 } from 'lucide-react-native';
import { useState } from 'react';
import {
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/BottomSheet';
import { MiniMap } from '@/components/MiniMap';
import { BackButton, Button, DrinkIcon, IconButton, Row } from '@/components/ui';
import { formatDate, type HyveEvent } from '@/data/events';
import { findEvent } from '@/store/app';
import { colors, fonts, radius } from '@/theme';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = findEvent(id);
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, 480);
  const [page, setPage] = useState(0);
  const [dealOpen, setDealOpen] = useState(false);

  if (!event) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 16 }]}>
        <BackButton onPress={() => router.back()} />
        <Text style={styles.h2}>Event nicht gefunden.</Text>
      </View>
    );
  }

  const share = async () => {
    try {
      await Share.share({ message: `${event.title} – ${formatDate(event.date)}, ${event.start} Uhr @ ${event.venue}` });
    } catch {
      // Not supported in every browser.
    }
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / width));

  return (
    <View style={styles.root}>
      <FlatList
        data={[0]}
        keyExtractor={() => 'content'}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        renderItem={() => (
          <>
            <View style={{ height: 300 }}>
              <FlatList
                data={event.images}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={onScroll}
                keyExtractor={(_, i) => String(i)}
                renderItem={({ item }) => <Image source={item} style={{ width, height: 300 }} contentFit="cover" />}
              />
              {event.images.length > 1 ? (
                <View style={styles.dots}>
                  {event.images.map((_, i) => (
                    <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
                  ))}
                </View>
              ) : null}
            </View>

            <View style={styles.sheet}>
              <Text style={styles.title}>{event.title}</Text>
              <Row gap={18} style={{ marginTop: 12 }}>
                <Row gap={6}>
                  <Calendar size={18} color={colors.text} strokeWidth={1.8} />
                  <Text style={styles.metaStrong}>{formatDate(event.date)}</Text>
                </Row>
                <Row gap={6}>
                  <Clock size={18} color={colors.text} strokeWidth={1.8} />
                  <Text style={styles.metaStrong}>
                    {event.start} - {event.end} Uhr
                  </Text>
                </Row>
              </Row>
              <Row gap={6} style={{ marginTop: 10 }}>
                <MapPin size={18} color={colors.text} strokeWidth={1.8} />
                <Text style={styles.metaStrong}>{event.city}</Text>
              </Row>

              <Row gap={12} style={{ marginTop: 26 }}>
                <View style={styles.orgAvatar}>
                  <Text style={styles.orgInitial}>{event.organizer.name.slice(0, 1)}</Text>
                </View>
                <View>
                  <Text style={styles.orgName}>{event.organizer.name}</Text>
                  <Text style={styles.orgRole}>Organizer</Text>
                </View>
              </Row>

              <Text style={styles.description}>{event.description}</Text>

              <Text style={styles.section}>Preis</Text>
              {event.prices.map((p) => (
                <Text key={p.label} style={styles.muted}>
                  {p.label}: {p.amount === 0 ? 'Gratis' : `${p.amount} €`}
                </Text>
              ))}

              <Text style={styles.section}>Location</Text>
              <Row gap={6}>
                <MapPin size={14} color={colors.textMuted} />
                <Text style={[styles.muted, { fontSize: 12 }]}>{event.address}</Text>
              </Row>
              <MiniMap coordinate={event.coordinate} style={{ marginTop: 12 }} />

              {event.deal ? (
                <>
                  <Text style={styles.section}>Deal</Text>
                  <DealCard event={event} onPress={() => setDealOpen(true)} />
                </>
              ) : null}
            </View>
          </>
        )}
      />

      <View style={[styles.topBar, { top: insets.top + 12 }]} pointerEvents="box-none">
        <BackButton tone="white" onPress={() => (router.canGoBack() ? router.back() : router.replace('/karte'))} />
        <Row gap={12}>
          <IconButton icon={Link2} tone="white" label="Link kopieren" onPress={() => Clipboard.setStringAsync(`https://hyveup.app/event/${event.id}`)} />
          <IconButton icon={Share2} tone="white" label="Teilen" onPress={share} />
        </Row>
      </View>

      {event.deal ? <DealSheet event={event} visible={dealOpen} onClose={() => setDealOpen(false)} /> : null}
    </View>
  );
}

function DealCard({ event, onPress }: { event: HyveEvent; onPress: () => void }) {
  const deal = event.deal!;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.deal}>
      <Row gap={10}>
        <DrinkIcon size={26} />
        <Text style={styles.dealTitle}>{deal.title}</Text>
      </Row>
      <Text style={styles.dealText}>{deal.description}</Text>
      <View style={styles.dash} />
      <Text style={styles.dealCode}>Code: {deal.code}</Text>
      <Text style={styles.dealTerms}>{deal.terms}</Text>
    </Pressable>
  );
}

/** Voucher sheet shown when the deal is tapped. */
function DealSheet({ event, visible, onClose }: { event: HyveEvent; visible: boolean; onClose: () => void }) {
  const deal = event.deal!;
  const [copied, setCopied] = useState(false);
  const [redeemed, setRedeemed] = useState(false);
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={{ paddingHorizontal: 24, paddingBottom: 8, alignItems: 'center' }}>
        <View style={styles.voucherIcon}>
          <DrinkIcon size={34} />
        </View>
        <Text style={[styles.title, { fontSize: 24, marginTop: 16 }]}>{deal.title}</Text>
        <Text style={[styles.muted, { textAlign: 'center', marginTop: 6 }]}>{deal.description}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Code kopieren"
          onPress={async () => {
            await Clipboard.setStringAsync(deal.code);
            setCopied(true);
          }}
          style={styles.codeBox}>
          <Text style={styles.codeText}>{deal.code}</Text>
          {copied ? <Check size={20} color={colors.primary} /> : <Copy size={20} color={colors.primary} />}
        </Pressable>
        <Text style={[styles.muted, { fontSize: 12, textAlign: 'center' }]}>{deal.terms}</Text>

        <Button
          title={redeemed ? 'Voucher gesichert ✓' : 'Voucher sichern'}
          disabled={redeemed}
          onPress={() => setRedeemed(true)}
          style={{ alignSelf: 'stretch', marginTop: 24 }}
        />
        <Button variant="ghost" title="Schließen" onPress={onClose} style={{ alignSelf: 'stretch' }} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  missing: { flex: 1, paddingHorizontal: 16, gap: 24, backgroundColor: colors.white },
  h2: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  topBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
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
  metaStrong: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  orgAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1A1033',
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orgInitial: { fontFamily: fonts.bold, fontSize: 16, color: '#FF4FA3' },
  orgName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  orgRole: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 2 },
  description: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 24, color: colors.textMuted, marginTop: 24 },
  section: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text, marginTop: 26, marginBottom: 10 },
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
});
