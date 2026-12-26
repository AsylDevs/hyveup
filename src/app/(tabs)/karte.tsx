import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EventMap } from '@/components/EventMap';
import { EventOfTheDay, MapEventCard, PopularRow, TodayTile } from '@/components/EventCards';
import { EventsState } from '@/components/EventsState';
import { FilterSheet } from '@/components/FilterSheet';
import { MapPinOnMap } from '@/components/Glyphs';
import { SearchBar } from '@/components/SearchBar';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Menu, Navigation } from '@/components/icons';
import { Muted, SectionTitle } from '@/components/ui';
import { MUNICH } from '@/data/events';
import { eventsView } from '@/lib/eventsView';
import { applyFilters } from '@/lib/filters';
import { mapCards, popularEvents, realFirst } from '@/lib/sample';
import { isoDay } from '@/lib/schedule';
import { useApp, useEvents } from '@/store/app';
import { DESIGN_WIDTH, colors, radius, shadow } from '@/theme';

/** "Karte" tab: the event map with a card carousel, plus the list view and filter sheet. */
export default function KarteScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth, 480);
  const filters = useApp((s) => s.filters);
  const events = useEvents();
  const visible = useMemo(() => applyFilters(events, filters), [events, filters]);
  // Map cards: the next real events first, then the samples (src/lib/sample.ts).
  const cards = useMemo(() => mapCards(visible), [visible]);
  const status = useApp((s) => s.eventsStatus);
  const view = eventsView(status, events.length, visible.length);
  const [mode, setMode] = useState<'map' | 'list'>('map');
  const [filterOpen, setFilterOpen] = useState(false);
  const [pickedId, setSelectedId] = useState<string | null>(null);
  // Until someone picks a pin or swipes, the first card's event is the selected one.
  const selectedId = pickedId && cards.some((e) => e.id === pickedId) ? pickedId : (cards[0]?.id ?? null);
  const [recenterKey, setRecenterKey] = useState(0);
  const carousel = useRef<FlatList>(null);

  const cardWidth = Math.round(width * (341 / DESIGN_WIDTH));
  const cardGap = 14;
  const open = (id: string) => router.push({ pathname: '/event/[id]', params: { id } });

  const selectFromMap = (id: string) => {
    setSelectedId(id);
    const index = cards.findIndex((e) => e.id === id);
    if (index >= 0) carousel.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
  };

  const onCarouselEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + cardGap));
    const ev = cards[Math.max(0, Math.min(cards.length - 1, i))];
    if (ev) setSelectedId(ev.id);
  };

  const search = (
    <SearchBar
      value={filters.query ? `„${filters.query}“` : filters.city || 'München'}
      onPress={() => setFilterOpen(true)}
      trailingIcon={mode === 'map' ? Menu : MapPinOnMap}
      trailingLabel={mode === 'map' ? 'Listenansicht' : 'Kartenansicht'}
      onTrailingPress={() => setMode(mode === 'map' ? 'list' : 'map')}
      style={styles.search}
    />
  );

  if (mode === 'list') {
    const todayIso = isoDay(new Date());
    // Real events before the samples (src/lib/sample.ts), each in date order.
    const today = realFirst(visible.filter((e) => e.date === todayIso));
    const upcoming = realFirst(visible.filter((e) => e.date > todayIso));
    const popular = popularEvents(visible);
    const highlight = visible.find((e) => e.eventOfTheDay) ?? visible[0];
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE + insets.bottom }}>
          <View style={{ paddingHorizontal: 16, marginBottom: 28 }}>{search}</View>

          {view !== 'list' || !highlight ? (
            <EventsState view={view === 'list' ? 'filtered' : view} style={{ marginTop: 48 }} />
          ) : (
            <>
              <SectionTitle title="Heute" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
                {(today.length ? today : realFirst(visible)).map((e) => (
                  <TodayTile key={e.id} event={e} onPress={() => open(e.id)} />
                ))}
              </ScrollView>

              <View style={{ marginTop: 28 }}>
                <SectionTitle title="Popular" action="View more" onAction={() => setFilterOpen(true)} />
                <View style={{ gap: 14 }}>
                  {popular.map((e) => (
                    <PopularRow key={e.id} event={e} onPress={() => open(e.id)} />
                  ))}
                  {popular.length === 0 ? <Muted style={{ paddingHorizontal: 16 }}>Keine beliebten Events für diese Filter.</Muted> : null}
                </View>
              </View>

              <View style={{ marginVertical: 32 }}>
                <EventOfTheDay event={highlight} onPress={() => open(highlight.id)} />
              </View>

              <SectionTitle title="Demnächst" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
                {upcoming.map((e) => (
                  <TodayTile key={e.id} event={e} onPress={() => open(e.id)} />
                ))}
              </ScrollView>
            </>
          )}
        </ScrollView>
        <FilterSheet visible={filterOpen} onClose={() => setFilterOpen(false)} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <EventMap
        events={visible}
        selectedId={selectedId}
        onSelectEvent={selectFromMap}
        userLocation={MUNICH}
        center={MUNICH}
        zoom={11.6}
        recenterKey={recenterKey}
      />

      <View style={[styles.topOverlay, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        {search}
      </View>

      <View style={[styles.bottomOverlay, { paddingBottom: TAB_BAR_SPACE + insets.bottom - 4 }]} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Auf meinen Standort zentrieren"
          onPress={() => setRecenterKey((k) => k + 1)}
          style={[styles.locate, shadow(1)]}>
          <Navigation size={22} color={colors.text} strokeWidth={1.8} />
        </Pressable>

        <FlatList
          ref={carousel}
          data={cards}
          horizontal
          keyExtractor={(e) => e.id}
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + cardGap}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: (width - cardWidth) / 2, gap: cardGap, paddingVertical: 12 }}
          getItemLayout={(_, index) => ({ length: cardWidth + cardGap, offset: (cardWidth + cardGap) * index, index })}
          onMomentumScrollEnd={onCarouselEnd}
          renderItem={({ item }) => <MapEventCard event={item} width={cardWidth} onPress={() => open(item.id)} />}
          ListEmptyComponent={
            view !== 'list' ? <EventsState view={view} style={[styles.stateCard, shadow(1), { width: cardWidth }]} /> : null
          }
        />
      </View>

      <FilterSheet visible={filterOpen} onClose={() => setFilterOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.mapBase },
  search: { width: '100%' },
  topOverlay: { position: 'absolute', top: 0, left: 16, right: 16 },
  bottomOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  locate: {
    alignSelf: 'flex-end',
    marginRight: 29,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hList: { paddingHorizontal: 16, gap: 14, paddingBottom: 4 },
  stateCard: { backgroundColor: colors.white, borderRadius: radius.lg, paddingVertical: 20 },
});
