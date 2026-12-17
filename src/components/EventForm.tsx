import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { maxFontScale, Text, useLargeText } from '@/components/Text';
import { messageOf, type EventDraft, type NewEventInput } from '@/api';
import { categoryIcons, dealTypes } from '@/components/categoryIcons';
import { AddressField, placeText } from '@/components/AddressField';
import { MiniMap } from '@/components/MiniMap';
import { DateTimeField } from '@/components/DateTimeField';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { ImagePlus, Plus, Upload, X } from '@/components/icons';
import { BackButton, Button, Chip, TextField } from '@/components/ui';
import { MUNICH, categories, type CategoryId, type DealType, type HyveEvent } from '@/data/events';
import { parsePrice } from '@/lib/format';
import { searchPlaces, type Place } from '@/lib/places';
import { prepareCover } from '@/lib/prepareImage';
import { checkVideo, MAX_VIDEO_SECONDS, videoType, type VideoMimeType } from '@/lib/upload';
import { checkSchedule, endsNextDay, isoDay, MAX_REPEAT_WEEKS, MAX_YEARS_AHEAD, shortDays, suggestEnd, weeklyDates } from '@/lib/schedule';
import { choiceLabel, importNotes } from '@/lib/eventImport';
import { normalizeWebsite } from '@/lib/website';
import { useApp } from '@/store/app';
import { colors, fonts } from '@/theme';

type PriceRow = { group: string; amount: string };
type PickedImage = { uri: string; width?: number; height?: number };
/** A picked "Feed" file: a picture (scaled down on saving) or a video (uploaded as is). */
type PickedFeed = (PickedImage & { kind: 'image' }) | { kind: 'video'; uri: string; mimeType: VideoMimeType };

type Props = {
  /** The event being edited; empty form when missing. */
  initial?: HyveEvent;
  submitLabel: string;
  /**
   * Saves the event; a thrown error is shown above the button. `weeks` is how many weekly events
   * to create (1 unless `repeatWeekly` offers more). `more` is true when the event came from a
   * calendar page that still has events to enter: the form then stays open with the next one, so
   * the screen should not navigate away.
   */
  onSubmit: (input: NewEventInput, weeks: number, more: boolean) => Promise<void>;
  onBack: () => void;
  /** Under the button, e.g. "Event löschen" when editing. */
  footer?: ReactNode;
  /** A muted line above the title field, e.g. what a copy took over. */
  notice?: string;
  /** Offers "Wöchentlich wiederholen" (a copy of a weekly night): 1–4 events, one week apart. */
  repeatWeekly?: boolean;
  /**
   * Offers "Von Website übernehmen" above the title (the team's "Event eintragen"): reads the
   * organizer's event page and fills in the form; nothing is saved until the button below.
   */
  onImport?: (url: string) => Promise<EventDraft>;
  /**
   * With `onImport`: offers "Bild übernehmen" when the page has a picture. Downloads it on request
   * only (pictures need the organizer's okay) and returns something to show and upload as the cover.
   */
  onImportImage?: (imageUrl: string) => Promise<string>;
};

/** Tells calendar-page events apart (the same title can come on several days). */
const choiceKey = (c: EventDraft) => `${c.date}-${c.start}-${c.title}`;

/** Saved when the description is left empty. */
const NO_DESCRIPTION = 'Weitere Infos folgen.';

const formatAmount = (amount: number) => String(amount).replace('.', ',');


/**
 * The Create Event form from Figma ("Erstelle"), also used to edit an own event. Keeps the cover
 * and the map position of an edited event unless they are changed.
 */
export function EventForm({ initial, submitLabel, onSubmit, onBack, footer, notice, repeatWeekly, onImport, onImportImage }: Props) {
  const insets = useSafeAreaInsets();
  // Large system text: Datum and Zeit don't fit side by side, so Zeit goes below.
  const large = useLargeText();
  const profile = useApp((s) => s.profile);
  const [busy, setBusy] = useState(false);

  const [cover, setCover] = useState<PickedImage | null>(null);
  // True while the cover is the imported page's picture (another pick from the page drops it).
  const [coverFromPage, setCoverFromPage] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial && initial.description !== NO_DESCRIPTION ? initial.description : '');
  const [date, setDate] = useState<string | null>(initial?.date ?? null);
  const [start, setStart] = useState<string | null>(initial?.start || null);
  const [end, setEnd] = useState<string | null>(initial?.end || null);
  const [prices, setPrices] = useState<PriceRow[]>(
    initial?.prices.length ? initial.prices.map((p) => ({ group: p.label, amount: formatAmount(p.amount) })) : [{ group: '', amount: '' }],
  );
  const [address, setAddress] = useState(initial?.address ?? '');
  // The place picked from the suggestions; an edited event starts with its own.
  const [place, setPlace] = useState<Place | null>(
    initial ? { title: initial.venue, address: initial.address, district: initial.district, coordinate: initial.coordinate } : null,
  );
  const [category, setCategory] = useState<CategoryId>(initial?.category ?? 'bildung');
  const [website, setWebsite] = useState(initial?.website ?? '');
  const [dealType, setDealType] = useState<DealType>(initial?.deal?.type ?? 'drink');
  const [dealTitle, setDealTitle] = useState(initial?.deal?.title ?? '');
  const [dealText, setDealText] = useState(initial?.deal?.description ?? '');
  const [dealCode, setDealCode] = useState(initial?.deal?.code ?? '');
  const [dealTerms, setDealTerms] = useState(initial?.deal?.terms ?? '');
  // The "Feed" item: undefined keeps the edited event's one, null removes it.
  const [feed, setFeed] = useState<PickedFeed | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [weeks, setWeeks] = useState(1);
  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState<{ text: string; problem: boolean } | null>(null);
  // The imported page's picture link, offered as the cover until taken over.
  const [pageImage, setPageImage] = useState<string | null>(null);
  const [takingImage, setTakingImage] = useState(false);
  const [imageNote, setImageNote] = useState<{ text: string; problem: boolean } | null>(null);
  // A calendar page with several upcoming events: all of them, and the one in the form.
  const [choices, setChoices] = useState<EventDraft[]>([]);
  const [chosen, setChosen] = useState(0);
  // Calendar-page events already entered in this sitting (by `choiceKey`), and the line saying so.
  const [done, setDone] = useState<string[]>([]);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);
  const formal = profile?.type === 'company';
  // Events the team enters from a website, and events saved without a price, may leave it open;
  // in every other form no price means the event is free.
  const priceOptional = !!onImport || initial?.prices.length === 0;

  const now = new Date();
  const today = isoDay(now);
  const lastDay = isoDay(new Date(now.getFullYear() + MAX_YEARS_AHEAD, now.getMonth(), now.getDate()));

  const pickFeed = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 1, videoMaxDuration: MAX_VIDEO_SECONDS });
    const asset = !res.canceled ? res.assets[0] : undefined;
    if (!asset) return;
    if (asset.type !== 'video') {
      setFeed({ kind: 'image', uri: asset.uri, width: asset.width, height: asset.height });
      return;
    }
    const fileName = asset.fileName ?? asset.uri;
    const problem = checkVideo({ ...asset, fileName });
    const mimeType = videoType(asset.mimeType, fileName);
    if (problem || !mimeType) {
      setError(problem);
      return;
    }
    setError(null);
    setFeed({ kind: 'video', uri: asset.uri, mimeType });
  };

  const pickCover = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    const asset = !res.canceled ? res.assets[0] : undefined;
    if (!asset) return;
    setCover({ uri: asset.uri, width: asset.width, height: asset.height });
    setCoverFromPage(false);
  };

  /**
   * Fills the form from an imported draft. `replace` (another event of the same calendar page)
   * also empties what the new one doesn't have, so nothing of the previous pick stays behind.
   */
  const applyDraft = (draft: EventDraft, replace: boolean) => {
    setPageImage(draft.image ?? null);
    setImageNote(null);
    const notes = importNotes(draft, today);
    if (draft.title || replace) setTitle(draft.title);
    if (draft.description || replace) setDescription(draft.description);
    const dateOk = !!draft.date && draft.date >= today && draft.date <= lastDay;
    if (dateOk) setDate(draft.date);
    else if (replace) setDate(null);
    if (draft.start) {
      setStart(draft.start);
      setEnd(draft.end ?? suggestEnd(draft.start));
    } else if (replace) {
      setStart(null);
      setEnd(null);
    }
    if (draft.prices.length) setPrices(draft.prices.map((p) => ({ group: p.label === 'Ticket' || p.label === 'Eintritt' ? '' : p.label, amount: formatAmount(p.amount) })));
    else if (replace) setPrices([{ group: '', amount: '' }]);
    const where = draft.address || draft.venue;
    if (where || replace) {
      setAddress(where);
      setPlace(null);
    }
    if (draft.website) setWebsite(draft.website);
    if (draft.category) setCategory(draft.category);
    setImported({ text: notes.join(' '), problem: draft.partial || draft.cancelled || !dateOk });
  };

  const runImport = async () => {
    if (!onImport || importing) return;
    setImporting(true);
    setImported(null);
    setPageImage(null);
    setImageNote(null);
    setChoices([]);
    setDone([]);
    setSavedNote(null);
    try {
      const draft = await onImport(importUrl);
      applyDraft(draft, false);
      if (draft.choices && draft.choices.length > 1) {
        setChoices(draft.choices);
        setChosen(Math.max(0, draft.choices.findIndex((c) => c.title === draft.title && c.date === draft.date && c.start === draft.start)));
      }
    } catch (e) {
      setImported({ text: messageOf(e), problem: true });
    } finally {
      setImporting(false);
    }
  };

  const choose = (index: number) => {
    const choice = choices[index];
    if (!choice || index === chosen) return;
    setChosen(index);
    setSavedNote(null);
    if (coverFromPage) {
      setCover(null);
      setCoverFromPage(false);
    }
    applyDraft(choice, true);
  };

  const takeImage = async () => {
    if (!onImportImage || !pageImage || takingImage) return;
    setTakingImage(true);
    setImageNote(null);
    try {
      const uri = await onImportImage(pageImage);
      // The size is read when the picture is scaled for the upload.
      setCover({ uri });
      setCoverFromPage(true);
      setPageImage(null);
      setImageNote({ text: 'Bild der Seite ist jetzt das Titelbild. Tippe oben auf das Bild, um ein anderes zu wählen.', problem: false });
    } catch (e) {
      setImageNote({ text: messageOf(e), problem: true });
    } finally {
      setTakingImage(false);
    }
  };

  const submit = async () => {
    if (busy) return;
    if (!title.trim()) {
      setError('Bitte gib einen Titel an.');
      return;
    }
    const problem = checkSchedule({ date, start, end });
    if (problem || !date || !start || !end) {
      setError(problem);
      return;
    }
    if (repeatWeekly && weeklyDates(date, weeks).some((day) => day > lastDay)) {
      setError('Bitte wähle ein Datum innerhalb der nächsten zwei Jahre.');
      return;
    }
    if (dealTitle.trim() && !dealCode.trim()) {
      setError('Bitte gib einen Code für den Deal an.');
      return;
    }
    const link = normalizeWebsite(website);
    if ('error' in link) {
      setError(link.error);
      return;
    }
    if (!address.trim()) {
      setError('Bitte gib eine Adresse an.');
      return;
    }
    setError(null);
    const input: NewEventInput = {
      title: title.trim(),
      tagline: description.slice(0, 80),
      description: description.trim() || NO_DESCRIPTION,
      category,
      date,
      start,
      end,
      // Filled in below from the picked or looked-up place.
      venue: '',
      district: '',
      city: 'München',
      address: '',
      coordinate: MUNICH,
      prices: prices
        .filter((p) => p.amount.trim())
        .map((p) => ({ label: p.group || 'Ticket', amount: parsePrice(p.amount) })),
      deal: dealTitle.trim()
        ? { type: dealType, title: dealTitle.trim(), description: dealText.trim(), code: dealCode.trim(), terms: dealTerms.trim() }
        : undefined,
      website: link.url ?? undefined,
    };
    if (!input.prices.length && !priceOptional) input.prices = [{ label: 'Eintritt', amount: 0 }];
    setBusy(true);
    try {
      // Typed but not picked: take the search's best match.
      let at = place;
      if (!at) {
        const found = await searchPlaces(address);
        at = found.places[0] ?? null;
        if (!at) {
          setError(
            found.offline
              ? 'Die Adresssuche ist gerade nicht erreichbar. Bitte versuch es gleich noch einmal.'
              : 'Wir haben diese Adresse nicht gefunden. Bitte wähl einen Vorschlag aus der Liste.',
          );
          return;
        }
        setPlace(at);
        setAddress(placeText(at));
      }
      const own = initial && at.address === initial.address && at.coordinate === initial.coordinate;
      input.venue = own ? initial.venue : at.name ?? (profile?.type === 'company' ? profile.orgName : undefined) ?? at.title;
      input.district = at.district;
      input.address = at.address;
      input.coordinate = at.coordinate;
      if (cover) {
        // Scaled to 1600 px and saved as JPEG before the upload.
        const photo = await prepareCover(cover.uri, cover.width, cover.height);
        input.coverUri = photo.uri;
        input.coverData = photo.base64;
      }
      if (feed === null) input.feed = null;
      else if (feed?.kind === 'video') input.feed = feed;
      else if (feed) {
        const photo = await prepareCover(feed.uri, feed.width, feed.height);
        input.feed = { kind: 'image', uri: photo.uri, data: photo.base64 };
      }
      // From a calendar page with events still to enter: stay here and go on with the next one.
      const current = choices[chosen];
      const left = current ? choices.filter((c) => c !== current && !done.includes(choiceKey(c))) : [];
      await onSubmit(input, repeatWeekly ? weeks : 1, left.length > 0);
      if (current && left.length) {
        const nowDone = [...done, choiceKey(current)];
        const open = (i: number) => !nowDone.includes(choiceKey(choices[i]));
        let next = choices.findIndex((c, i) => i > chosen && open(i));
        if (next < 0) next = choices.findIndex((c, i) => open(i));
        setDone(nowDone);
        setChosen(next);
        // Nothing of the saved event stays behind: its pictures, deal and repeat go too.
        setCover(null);
        setCoverFromPage(false);
        setFeed(undefined);
        setDealTitle('');
        setDealText('');
        setDealCode('');
        setDealTerms('');
        setWeeks(1);
        applyDraft(choices[next], true);
        const rest = left.length - 1;
        setSavedNote(
          `„${input.title}“ ist eingetragen. Jetzt das nächste Event der Seite${rest ? ` (danach noch ${rest})` : ''}, oder zurück, wenn du fertig bist.`,
        );
        scroll.current?.scrollTo({ y: 0, animated: false });
      }
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const shownCover = cover ? { uri: cover.uri } : initial?.images[0];
  const feedKind = feed === undefined ? initial?.feed?.kind : feed?.kind;

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom + 8 }} keyboardShouldPersistTaps="handled">
        {/* The cover button lies behind the back button, so the two controls are siblings, not nested.
            The back button comes first (keyboard and screen-reader order) and is drawn on top. */}
        <View style={styles.header}>
          <View pointerEvents="box-none" style={styles.headerTop}>
            <BackButton tone="white" onPress={onBack} />
          </View>
          <Pressable onPress={pickCover} accessibilityRole="button" accessibilityLabel={shownCover ? 'Titelbild ändern' : 'Titelbild hinzufügen'} style={[StyleSheet.absoluteFill, styles.coverButton, { paddingTop: insets.top + 16 }]}>
            {shownCover ? <Image source={shownCover} accessibilityLabel="" style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
            {!shownCover ? <ImagePlus size={48} color={colors.white} strokeWidth={1.6} style={{ marginTop: 24 }} /> : null}
          </Pressable>
        </View>

        <View style={styles.form}>
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          {onImport ? (
            <Field label="Von Website übernehmen">
              <View style={styles.importRow}>
                <TextField
                  variant="filled"
                  placeholder="Link zur Event-Seite"
                  accessibilityLabel="Link zur Event-Seite"
                  value={importUrl}
                  onChangeText={setImportUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                  onSubmitEditing={runImport}
                  containerStyle={{ flex: 1 }}
                />
                <Button compact variant="outline" title="Übernehmen" onPress={runImport} loading={importing} disabled={!importUrl.trim()} style={styles.importButton} />
              </View>
              {imported ? (
                <Text style={[styles.hint, { marginTop: 6 }, imported.problem && { color: colors.text }]} accessibilityRole={imported.problem ? 'alert' : undefined}>
                  {imported.text}
                </Text>
              ) : null}
              {choices.length > 1 ? (
                <View style={{ marginTop: 8 }}>
                  {savedNote ? (
                    <Text style={[styles.hint, styles.savedNote]} accessibilityLiveRegion="polite" accessibilityRole="alert">
                      {savedNote}
                    </Text>
                  ) : null}
                  <Text style={styles.hint}>
                    {`Auf der Seite stehen ${choices.length} kommende Events${done.length ? `, ${done.length} davon schon eingetragen` : ''}. Tippe auf eins, um stattdessen dieses einzutragen.`}
                  </Text>
                  <View style={styles.choiceRow}>
                    {choices.map((c, i) => {
                      const entered = done.includes(choiceKey(c));
                      return (
                        <Chip
                          key={choiceKey(c)}
                          label={entered ? `✓ ${choiceLabel(c)}` : choiceLabel(c)}
                          active={i === chosen}
                          onPress={entered ? undefined : () => choose(i)}
                          style={entered ? styles.choiceDone : undefined}
                        />
                      );
                    })}
                  </View>
                </View>
              ) : null}
              {pageImage && onImportImage ? (
                <View style={[styles.importImage, large && styles.importImageLarge]}>
                  <Text style={[styles.hint, { flexShrink: 1 }]}>Die Seite hat ein Bild. Nur übernehmen, wenn der Veranstalter uns seine Bilder erlaubt hat.</Text>
                  <Button compact variant="outline" title="Bild übernehmen" onPress={takeImage} loading={takingImage} style={styles.importButton} />
                </View>
              ) : null}
              {imageNote ? (
                <Text style={[styles.hint, { marginTop: 6 }, imageNote.problem && { color: colors.text }]} accessibilityRole={imageNote.problem ? 'alert' : undefined}>
                  {imageNote.text}
                </Text>
              ) : null}
            </Field>
          ) : null}
          <TextField variant="filled" placeholder="Titel..." value={title} onChangeText={setTitle} />
          <TextField variant="filled" placeholder="Beschreibung..." value={description} onChangeText={setDescription} multilineHeight={190} />

          <View style={large ? styles.stack : styles.row}>
            <Field label="Datum" flex={large ? undefined : 1}>
              <DateTimeField
                mode="date"
                value={date}
                onChange={setDate}
                placeholder="29.01.2025"
                accessibilityLabel="Datum wählen"
                minimumDate={today}
                maximumDate={lastDay}
              />
            </Field>
            <Field label="Zeit" flex={large ? undefined : 1.35}>
              <View style={styles.timeBox}>
                <DateTimeField
                  bare
                  mode="time"
                  value={start}
                  onChange={(value) => {
                    setStart(value);
                    if (value && !end) setEnd(suggestEnd(value));
                  }}
                  placeholder="18:00"
                  accessibilityLabel="Beginn wählen"
                  style={styles.timePart}
                />
                <Text style={[styles.timeUnit, !start && !end && { color: colors.textMuted }]} maxFontSizeMultiplier={maxFontScale.heading}>–</Text>
                <DateTimeField bare mode="time" value={end} onChange={setEnd} placeholder="22:00" accessibilityLabel="Ende wählen" style={styles.timePart} />
                <Text style={[styles.timeUnit, !start && !end && { color: colors.textMuted }]} maxFontSizeMultiplier={maxFontScale.heading}>Uhr</Text>
              </View>
            </Field>
          </View>
          {endsNextDay(start, end) ? <Text style={styles.hint}>Endet am nächsten Tag um {end} Uhr.</Text> : null}

          {repeatWeekly ? (
            <Field label="Wöchentlich wiederholen">
              <View style={styles.wrap}>
                {Array.from({ length: MAX_REPEAT_WEEKS }, (_, i) => i + 1).map((n) => (
                  <Chip key={n} tone="outline" label={n === 1 ? 'Nur einmal' : `${n} Wochen`} active={n === weeks} onPress={() => setWeeks(n)} />
                ))}
              </View>
              <Text style={[styles.hint, { marginTop: 6 }]}>
                {weeks > 1 && date
                  ? `Erstellt ${weeks} Events: ${shortDays(weeklyDates(date, weeks))}`
                  : formal
                    ? 'Für feste Abende: Erstellen Sie die nächsten Wochen in einem Schritt.'
                    : 'Für feste Abende: Erstell die nächsten Wochen in einem Schritt.'}
              </Text>
            </Field>
          ) : null}

          {prices.map((p, i) => (
            <View key={i} style={styles.row}>
              <Field label={i === 0 ? 'Zielgruppe' : undefined} flex={2.4}>
                <TextField
                  variant="filled"
                  placeholder="z. B. Studierende"
                  value={p.group}
                  onChangeText={(group) => setPrices(prices.map((x, j) => (j === i ? { ...x, group } : x)))}
                />
              </Field>
              <Field label={i === 0 ? 'Preis' : undefined} flex={1}>
                <TextField
                  variant="filled"
                  placeholder="5 €"
                  keyboardType="decimal-pad"
                  value={p.amount}
                  onChangeText={(amount) => setPrices(prices.map((x, j) => (j === i ? { ...x, amount } : x)))}
                />
              </Field>
            </View>
          ))}
          <Button
            compact
            variant="outline"
            title="Preis hinzufügen"
            icon={<Plus size={16} color={colors.textMuted} />}
            onPress={() => setPrices([...prices, { group: '', amount: '' }])}
            style={styles.addPrice}
            textStyle={styles.addPriceText}
          />
          {priceOptional ? (
            <Text style={styles.hint}>
              {formal ? 'Kein Preis bekannt? Lassen Sie das Feld leer. Gratis? Tragen Sie 0 ein.' : 'Kein Preis bekannt? Lass das Feld leer. Gratis? Trag 0 ein.'}
            </Text>
          ) : null}

          <Field label="Adresse">
            <AddressField
              value={address}
              selected={place}
              onChangeText={(text) => {
                setAddress(text);
                setPlace(null);
              }}
              onSelect={(picked) => {
                setPlace(picked);
                setAddress(placeText(picked));
              }}
            />
          </Field>
          {/* Remounted per place so the preview moves to it. */}
          <MiniMap key={place ? `${place.coordinate.latitude},${place.coordinate.longitude}` : 'munich'} coordinate={place?.coordinate ?? MUNICH} style={{ marginTop: -4 }} />

          <Field label="Kategorie">
            <View style={styles.wrap}>
              {categories.map((c) => {
                const Icon = categoryIcons[c.id];
                const active = c.id === category;
                return (
                  <Chip
                    key={c.id}
                    tone="outline"
                    label={c.label}
                    active={active}
                    onPress={() => setCategory(c.id)}
                    icon={<Icon size={14} color={active ? colors.white : colors.text} strokeWidth={1.6} />}
                    style={{ flexDirection: 'row-reverse' }}
                  />
                );
              })}
            </View>
          </Field>

          <Field label="Website">
            <TextField
              variant="filled"
              placeholder="Link"
              accessibilityLabel="Website oder Ticket-Link"
              value={website}
              onChangeText={setWebsite}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </Field>

          <Field label="Deal">
            <View style={styles.dealRow}>
              {dealTypes.map((d) => {
                const Icon = d.icon;
                const active = d.id === dealType;
                return (
                  <Pressable
                    key={d.id}
                    accessibilityRole="radio"
                    accessibilityLabel={d.label}
                    aria-checked={active}
                    onPress={() => setDealType(d.id)}
                    style={[styles.dealType, active && { backgroundColor: colors.primary }]}>
                    <Icon size={20} color={active ? colors.white : colors.text} strokeWidth={1.6} />
                  </Pressable>
                );
              })}
            </View>
          </Field>
          <TextField variant="filled" placeholder="Titel" value={dealTitle} onChangeText={setDealTitle} />
          <TextField variant="filled" placeholder="Beschreibung..." value={dealText} onChangeText={setDealText} multilineHeight={110} />
          <TextField variant="filled" placeholder="Code" value={dealCode} onChangeText={setDealCode} autoCapitalize="none" />
          <TextField variant="filled" placeholder="Einlösbedingung..." value={dealTerms} onChangeText={setDealTerms} multilineHeight={110} />

          <Field label="Feed">
            <View style={styles.upload}>
              <Pressable
                onPress={pickFeed}
                accessibilityRole="button"
                accessibilityLabel={feedKind ? 'Bild oder Video für den Feed ändern' : 'Bild oder Video für den Feed hochladen'}
                style={styles.uploadPick}>
                <Upload size={18} color={colors.textMuted} />
                <Text style={[styles.uploadText, feedKind && { color: colors.text }]} numberOfLines={1}>
                  {feedKind === 'video' ? 'Video ausgewählt ✓' : feedKind === 'image' ? 'Bild ausgewählt ✓' : 'Bild / Video hochladen'}
                </Text>
              </Pressable>
              {feedKind ? (
                <Pressable onPress={() => setFeed(null)} accessibilityRole="button" accessibilityLabel="Feed-Datei entfernen" hitSlop={8}>
                  <X size={18} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
            <Text style={[styles.hint, { marginTop: 6 }]}>Erscheint in „Entdecke“ statt des Titelbilds. Video: MP4 oder MOV, bis 60 Sekunden und 10 MB.</Text>
          </Field>

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
          <Button title={repeatWeekly && weeks > 1 ? `${weeks} Events erstellen` : submitLabel} onPress={submit} loading={busy} style={{ marginTop: 20 }} />
          {footer}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children, flex }: { label?: string; children: React.ReactNode; flex?: number }) {
  return (
    <View style={flex ? { flex } : undefined}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: { height: 296, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  coverButton: { alignItems: 'center', justifyContent: 'center' },
  headerTop: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16, paddingTop: 40, zIndex: 1 },
  form: { paddingHorizontal: 24, paddingTop: 28, gap: 16 },
  row: { flexDirection: 'row', gap: 12 },
  stack: { gap: 12 },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.text, marginBottom: 10, marginTop: 8 },
  addPrice: { marginTop: -2, borderColor: colors.border },
  addPriceText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  dealRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dealType: { width: 44, height: 40, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  upload: { height: 48, borderRadius: 10, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 },
  uploadPick: { flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', gap: 10 },
  uploadText: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted },
  timeBox: { minHeight: 48, borderRadius: 10, backgroundColor: colors.white, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 6 },
  timePart: { minWidth: 44 },
  timeUnit: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  importRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  savedNote: { color: colors.text, marginBottom: 6 },
  choiceDone: { opacity: 0.55 },
  importButton: { borderColor: colors.primary },
  importImage: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 8 },
  importImageLarge: { flexDirection: 'column', alignItems: 'flex-start' },
  notice: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: -8 },
  error: { fontFamily: fonts.regular, fontSize: 13, color: '#D92D20' },
});
