import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, Share as RNShare, StyleSheet, View, type ViewToken } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useLargeText } from '@/components/Text';
import { DealPill, SampleTag } from '@/components/EventCards';
import { EventsState } from '@/components/EventsState';
import { FeedVideo } from '@/components/FeedVideo';
import { OrgAvatar } from '@/components/Organizer';
import { SearchBar } from '@/components/SearchBar';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Heart, Share, Volume2, VolumeX } from '@/components/icons';
import { Row } from '@/components/ui';
import { formatDate, type HyveEvent } from '@/data/events';
import { eventsView } from '@/lib/eventsView';
import { useFeedSound } from '@/lib/feedSound';
import { applyFilters } from '@/lib/filters';
import { likeCount } from '@/lib/saved';
import { realFirst } from '@/lib/sample';
import { eventShareText } from '@/lib/share';
import { askForReminders } from '@/lib/useReminders';
import { useApp, useEvents } from '@/store/app';
import { colors, fonts, radius, shadow } from '@/theme';

/** A page counts as "on screen" (its video plays) once most of it is visible. */
const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

/** "Entdecke" tab: a full-screen, vertically paged feed of events. */
export default function EntdeckeScreen() {
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const filters = useApp((s) => s.filters);
  const events = useEvents();
  const status = useApp((s) => s.eventsStatus);
  // When nothing matches the filters the feed shows all events, so only loading, error and "no events" remain.
  const view = eventsView(status, events.length, events.length);
  const feed = useMemo(() => {
    // Real events before the samples (src/lib/sample.ts).
    const list = applyFilters(events, filters);
    return realFirst(list.length ? list : events);
  }, [events, filters]);
  // Feed videos play only on the visible page while this tab is shown (tabs stay mounted).
  const focused = useIsFocused();
  const [visibleId, setVisibleId] = useState<string | null>(null);
  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken<HyveEvent>[] }) => {
    setVisibleId(viewableItems[0]?.item.id ?? null);
  }, []);
  const activeId = visibleId ?? feed[0]?.id;

  return (
    <View style={styles.root} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 ? (
        <FlatList
          data={feed}
          keyExtractor={(e) => e.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={height}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          viewabilityConfig={VIEWABILITY}
          onViewableItemsChanged={onViewableItemsChanged}
          extraData={focused ? activeId : null}
          renderItem={({ item }) => (
            <FeedItem event={item} height={height} bottomInset={TAB_BAR_SPACE + insets.bottom} playing={focused && item.id === activeId} />
          )}
        />
      ) : null}
      {view !== 'list' ? (
        <View style={[StyleSheet.absoluteFill, styles.state]}>
          <EventsState view={view} tone="dark" />
        </View>
      ) : null}
      <View style={[styles.search, { top: insets.top + 12 }]} pointerEvents="box-none">
        <SearchBar value={filters.query ? `„${filters.query}“` : filters.city || 'München'} onPress={() => router.navigate('/karte')} />
      </View>
    </View>
  );
}

function FeedItem({ event, height, bottomInset, playing }: { event: HyveEvent; height: number; bottomInset: number; playing: boolean }) {
  const liked = useApp((s) => !!s.liked[event.id]);
  const counted = useApp((s) => !!s.likesCounted[event.id]);
  const large = useLargeText();
  // The buttons on the right sit above the card, which grows with large system text.
  const [cardHeight, setCardHeight] = useState(0);
  const toggleLike = useApp((s) => s.toggleLike);
  const open = () => router.push({ pathname: '/event/[id]', params: { id: event.id } });
  const like = () => {
    // A guest's saves stay on the device and move into the account at login or sign-up; reminders
    // need the account, so their permission is asked only when signed in.
    // Saving an event is the moment to ask for reminders (iOS/Android, once).
    if (!liked && useApp.getState().profile) void askForReminders();
    return toggleLike(event.id);
  };

  const share = async () => {
    try {
      await RNShare.share({ message: eventShareText(event) });
    } catch {
      // Sharing is not available in every browser; ignore.
    }
  };

  return (
    <View style={{ height }}>
      {/* The "Feed" picture or video when the organizer added one, else the cover (also the video's backdrop). */}
      <Image source={event.feed?.kind === 'image' ? event.feed.source : event.images[0]} accessibilityLabel="" style={StyleSheet.absoluteFill} contentFit="cover" />
      {event.feed?.kind === 'video' ? <FeedVideo uri={event.feed.uri} playing={playing} /> : null}
      {/* Above the card, on the photo: sample events are labelled as examples. */}
      <SampleTag event={event} style={{ left: 24, bottom: bottomInset + cardHeight + 22 }} />

      <View style={[styles.actions, { bottom: bottomInset + Math.max(150, cardHeight + 20) }]}>
        <Pressable onPress={like} accessibilityRole="button" accessibilityLabel="Gefällt mir" style={styles.action}>
          <Heart size={30} color={colors.white} fill={liked ? colors.white : 'transparent'} strokeWidth={1.6} />
          <Text style={styles.actionText}>{likeCount(event.likes, liked, counted)}</Text>
        </Pressable>
        <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Teilen" style={styles.action}>
          <Share size={28} color={colors.white} strokeWidth={1.6} />
        </Pressable>
        {event.feed?.kind === 'video' ? <SoundButton /> : null}
      </View>

      <Pressable onPress={open} accessibilityRole="button" style={[styles.card, shadow(1), { bottom: bottomInset }]}
        onLayout={(e) => setCardHeight(e.nativeEvent.layout.height)}>
        <Row style={[{ justifyContent: 'space-between' }, large && styles.wrap]}>
          <Text style={styles.title} numberOfLines={large ? 2 : 1}>
            {event.title}
          </Text>
          {/* Part of the card's button (no own stop for the keyboard). */}
          {event.deal ? <DealPill title={event.deal.title} /> : null}
        </Row>
        <Row gap={8} style={{ marginTop: 14 }}>
          <OrgAvatar name={event.organizer.name} logo={event.organizer.logo} size={24} />
          <Text style={styles.meta}>{event.organizer.name}</Text>
        </Row>
        <Row gap={6} style={[{ marginTop: 10 }, styles.wrap]}>
          <Text style={styles.meta}>{formatDate(event.date, 'short')}</Text>
          <View style={styles.sep} />
          <Text style={styles.meta}>{event.start} Uhr</Text>
          <View style={styles.sep} />
          <Text style={styles.meta}>{event.district}</Text>
        </Row>
      </Pressable>
    </View>
  );
}

/** Sound on/off for the feed's videos, under share (only on pages with a video). */
function SoundButton() {
  const on = useFeedSound((s) => s.on);
  const toggle = useFeedSound((s) => s.toggle);
  const Icon = on ? Volume2 : VolumeX;
  return (
    <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={on ? 'Ton ausschalten' : 'Ton einschalten'} style={styles.action}>
      <Icon size={28} color={colors.white} strokeWidth={1.6} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  search: { position: 'absolute', left: 16, right: 16 },
  state: { justifyContent: 'center', paddingBottom: 80 },
  actions: { position: 'absolute', right: 18, alignItems: 'center', gap: 26 },
  action: { alignItems: 'center', gap: 4 },
  actionText: { fontFamily: fonts.regular, fontSize: 11, color: colors.white },
  card: {
    position: 'absolute',
    left: 24,
    right: 24,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: 22,
    paddingVertical: 18,
    marginBottom: 12,
  },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.text, flexShrink: 1 },
  meta: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  sep: { width: 1, height: 14, backgroundColor: colors.text },
  wrap: { flexWrap: 'wrap', rowGap: 6 },
});
