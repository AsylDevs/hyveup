import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Heart, Share } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Share as RNShare, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DealPill } from '@/components/EventCards';
import { applyFilters } from '@/components/FilterSheet';
import { SearchBar } from '@/components/SearchBar';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Row } from '@/components/ui';
import { formatDate, type HyveEvent } from '@/data/events';
import { useApp, useEvents } from '@/store/app';
import { colors, fonts, radius, shadow } from '@/theme';

/** "Entdecke" tab: a full-screen, vertically paged feed of events. */
export default function EntdeckeScreen() {
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const filters = useApp((s) => s.filters);
  const events = useEvents();
  const feed = useMemo(() => {
    const list = applyFilters(events, filters);
    return list.length ? list : events;
  }, [events, filters]);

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
          renderItem={({ item }) => <FeedItem event={item} height={height} bottomInset={TAB_BAR_SPACE + insets.bottom} />}
        />
      ) : null}
      <View style={[styles.search, { top: insets.top + 12 }]} pointerEvents="box-none">
        <SearchBar value={filters.city || 'München'} onPress={() => router.navigate('/karte')} />
      </View>
    </View>
  );
}

function FeedItem({ event, height, bottomInset }: { event: HyveEvent; height: number; bottomInset: number }) {
  const liked = useApp((s) => !!s.liked[event.id]);
  const toggleLike = useApp((s) => s.toggleLike);
  const open = () => router.push({ pathname: '/event/[id]', params: { id: event.id } });

  const share = async () => {
    try {
      await RNShare.share({ message: `${event.title} – ${formatDate(event.date)}, ${event.start} Uhr @ ${event.venue}` });
    } catch {
      // Sharing is not available in every browser; ignore.
    }
  };

  return (
    <View style={{ height }}>
      <Image source={event.images[0]} style={StyleSheet.absoluteFill} contentFit="cover" />

      <View style={[styles.actions, { bottom: bottomInset + 150 }]}>
        <Pressable onPress={() => toggleLike(event.id)} accessibilityRole="button" accessibilityLabel="Gefällt mir" style={styles.action}>
          <Heart size={30} color={colors.white} fill={liked ? colors.white : 'transparent'} strokeWidth={1.6} />
          <Text style={styles.actionText}>{event.likes + (liked ? 1 : 0)}</Text>
        </Pressable>
        <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Teilen" style={styles.action}>
          <Share size={28} color={colors.white} strokeWidth={1.6} />
        </Pressable>
      </View>

      <Pressable onPress={open} accessibilityRole="button" style={[styles.card, shadow(1), { bottom: bottomInset }]}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={styles.title} numberOfLines={1}>
            {event.title}
          </Text>
          {event.deal ? <DealPill title={event.deal.title} onPress={open} /> : null}
        </Row>
        <Row gap={8} style={{ marginTop: 14 }}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{event.organizer.name.slice(0, 1)}</Text>
          </View>
          <Text style={styles.meta}>{event.organizer.name}</Text>
        </Row>
        <Row gap={6} style={{ marginTop: 10 }}>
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  search: { position: 'absolute', left: 16, right: 16 },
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
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#1A1033',
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 11, color: '#FF4FA3' },
  meta: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  sep: { width: 1, height: 14, backgroundColor: colors.text },
});
