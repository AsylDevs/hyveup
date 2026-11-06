import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/Text';
import { MapPin, Search } from '@/components/icons';
import { TextField } from '@/components/ui';
import { MIN_QUERY, searchPlaces, type Place } from '@/lib/places';
import { colors, fonts } from '@/theme';

const DEBOUNCE_MS = 300;

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  /** Called with the suggestion someone tapped. */
  onSelect: (place: Place) => void;
  /** The place the text belongs to (hides the list once one is picked). */
  selected: Place | null;
};

/** Text that goes with a picked place, e.g. "Olympiapark, Spiridon-Louis-Ring 21, 80809 München". */
export const placeText = (place: Place) => (place.name ? `${place.name}, ${place.address}` : place.address);

/** The Erstelle "Adresse" field with suggestions from the address search below it. */
export function AddressField({ value, onChangeText, onSelect, selected }: Props) {
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [offline, setOffline] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      request.current?.abort();
    },
    [],
  );

  const search = async (query: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSearching(true);
    try {
      const result = await searchPlaces(query, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setSuggestions(result.places);
      setOffline(result.offline);
      setSearched(query);
    } catch {
      // Aborted by a newer search.
    } finally {
      if (request.current === controller) setSearching(false);
    }
  };

  const change = (text: string) => {
    onChangeText(text);
    if (timer.current) clearTimeout(timer.current);
    if (text.trim().length < MIN_QUERY) {
      request.current?.abort();
      setSuggestions([]);
      setSearched('');
      setSearching(false);
      return;
    }
    timer.current = setTimeout(() => void search(text), DEBOUNCE_MS);
  };

  const pick = (place: Place) => {
    if (timer.current) clearTimeout(timer.current);
    request.current?.abort();
    setSuggestions([]);
    setSearched('');
    setSearching(false);
    onSelect(place);
  };

  const open = !selected && value.trim().length >= MIN_QUERY;
  const nothingFound = open && !searching && searched === value && !suggestions.length;

  return (
    <View>
      <TextField
        variant="filled"
        placeholder="Location"
        value={value}
        onChangeText={change}
        accessibilityLabel="Adresse suchen"
        autoCorrect={false}
        leading={<Search size={18} color={colors.textMuted} />}
        trailing={searching ? <ActivityIndicator size="small" color={colors.textMuted} /> : undefined}
      />
      {open && offline && !searching ? <Text style={styles.hint}>Die Adresssuche ist gerade nicht erreichbar.{suggestions.length ? ' Vorschläge aus hyve up:' : ''}</Text> : null}
      {open && suggestions.length ? (
        <View style={styles.list} accessibilityRole="list">
          {suggestions.map((place, i) => (
            <Pressable
              key={`${place.title}|${place.address}`}
              onPress={() => pick(place)}
              accessibilityRole="button"
              accessibilityLabel={`${place.title}, ${place.address}`}
              style={[styles.item, i > 0 && styles.itemBorder]}>
              <MapPin size={18} color={colors.primary} strokeWidth={1.6} />
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>
                  {place.title}
                </Text>
                {place.address !== place.title ? (
                  <Text style={styles.sub} numberOfLines={1}>
                    {place.address}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
      {nothingFound && !offline ? <Text style={styles.hint}>Keine Adresse gefunden. Versuch es mit Straße und Hausnummer.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 8, borderRadius: 10, backgroundColor: colors.white, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 11 },
  itemBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  title: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2 },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 8 },
});
