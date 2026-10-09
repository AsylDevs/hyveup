import { CalendarDays, MapPin } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { RangeSlider } from '@/components/RangeSlider';
import { Button, Chip, Label, TextField } from '@/components/ui';
import { categories, events, formatDate, type CategoryId } from '@/data/events';
import { PRICE_MAX, useApp, type Filters } from '@/store/app';
import { colors, fonts } from '@/theme';

/** Bucketed price distribution of all events, drawn as the histogram above the slider. */
function priceHistogram(buckets = 8) {
  const counts = new Array(buckets).fill(0);
  for (const e of events) {
    const p = Math.min(...e.prices.map((x) => x.amount));
    counts[Math.min(buckets - 1, Math.floor((p / PRICE_MAX) * buckets))] += 1;
  }
  const peak = Math.max(...counts, 1);
  // Soften the shape so empty buckets still read as a distribution.
  return counts.map((c, i) => 0.25 + (0.75 * c) / peak - Math.abs(i - buckets / 2) * 0.02);
}

const eventDates = Array.from(new Set(events.map((e) => e.date))).sort();

export function FilterSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} onClose={onClose} dim={false} style={styles.sheet}>
      {/* Mounted only while the sheet is open, so the draft starts from the saved filters each time. */}
      <FilterContent onClose={onClose} />
    </BottomSheet>
  );
}

function FilterContent({ onClose }: { onClose: () => void }) {
  const stored = useApp((s) => s.filters);
  const setFilters = useApp((s) => s.setFilters);
  const [draft, setDraft] = useState<Filters>(stored);
  const [datesOpen, setDatesOpen] = useState(false);
  const histogram = useMemo(() => priceHistogram(), []);

  const toggleCategory = (id: CategoryId | 'all') => {
    if (id === 'all') return setDraft({ ...draft, categories: [] });
    const has = draft.categories.includes(id);
    setDraft({ ...draft, categories: has ? draft.categories.filter((c) => c !== id) : [...draft.categories, id] });
  };

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Filter</Text>

        <Label style={styles.label}>Locations</Label>
        <TextField
          value={draft.city}
          onChangeText={(city) => setDraft({ ...draft, city })}
          placeholder="Stadt"
          trailing={<MapPin size={18} color={colors.text} />}
          style={{ fontSize: 13 }}
        />

        <Label style={styles.label}>Categories</Label>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 24 }} style={{ marginHorizontal: -24, paddingLeft: 24 }}>
          <Chip label="All" active={draft.categories.length === 0} onPress={() => toggleCategory('all')} />
          {categories.map((c) => (
            <Chip key={c.id} label={c.label} active={draft.categories.includes(c.id)} onPress={() => toggleCategory(c.id)} />
          ))}
        </ScrollView>

        <Label style={styles.label}>Dates</Label>
        <Pressable onPress={() => setDatesOpen((o) => !o)} accessibilityRole="button" style={styles.dateField}>
          <Text style={styles.dateText}>{draft.date ? formatDate(draft.date) : 'Alle Termine'}</Text>
          <CalendarDays size={18} color={colors.text} />
        </Pressable>
        {datesOpen ? (
          <View style={styles.dateList}>
            <Chip label="Alle" active={!draft.date} onPress={() => setDraft({ ...draft, date: null })} />
            {eventDates.map((d) => (
              <Chip key={d} label={formatDate(d)} active={draft.date === d} onPress={() => setDraft({ ...draft, date: d })} />
            ))}
          </View>
        ) : null}

        <View style={styles.priceHeader}>
          <Label style={[styles.label, { marginTop: 0 }]}>Price</Label>
          <Text style={styles.priceValue}>
            {draft.price[0]} € – {draft.price[1]}
            {draft.price[1] === PRICE_MAX ? '+' : ''} €
          </Text>
        </View>
        <RangeSlider min={0} max={PRICE_MAX} value={draft.price} onChange={(price) => setDraft({ ...draft, price })} histogram={histogram} />

        <Button
          title="Apply"
          style={{ marginTop: 24 }}
          onPress={() => {
            setFilters(draft);
            onClose();
          }}
        />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: { maxHeight: '64%', borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  content: { paddingHorizontal: 24, paddingBottom: 8 },
  title: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text, textAlign: 'center', marginBottom: 8 },
  label: { marginTop: 20, marginBottom: 12, fontFamily: fonts.semibold },
  dateField: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: { fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  dateList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  priceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 4 },
  priceValue: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
});

/** Apply the stored filters to the event list. */
export function applyFilters<T extends { category: CategoryId; date: string; prices: { amount: number }[] }>(list: T[], f: Filters) {
  return list.filter((e) => {
    if (f.categories.length && !f.categories.includes(e.category)) return false;
    if (f.date && e.date !== f.date) return false;
    const p = Math.min(...e.prices.map((x) => x.amount));
    const hi = f.price[1] >= PRICE_MAX ? Infinity : f.price[1];
    return p >= f.price[0] && p <= hi;
  });
}
