import type { HyveEvent } from '@/data/events';

/**
 * Sample events: the demo events from `src/data/events.ts` (`supabase/seed.sql` on the live
 * database). They have no creator; every event someone posts in Erstelle has one. The app labels
 * them as examples, so nobody on hyveup.de takes them for real nights out.
 */
export function isSample(event: Pick<HyveEvent, 'createdBy'>): boolean {
  return !event.createdBy;
}

/** Short label on cards and in the feed. */
export const SAMPLE_LABEL = 'Beispiel';

/** The note on a sample event's page and in its voucher sheet. */
export const sampleTexts = {
  title: 'Beispiel-Event',
  body: 'So sieht ein Event auf hyve up aus. Dieses findet nicht statt: Die ersten Münchner Veranstalter sind bald dabei.',
  deal: 'Beispiel-Deal: Probier aus, wie Voucher funktionieren. An der Tür gilt dieser Code nicht.',
} as const;

/**
 * Real events before the samples, otherwise in the given order (stable): once the first partners
 * post, their nights come first in Entdecke and the list instead of hiding between the examples.
 */
export function realFirst<T extends Pick<HyveEvent, 'createdBy'>>(events: T[]): T[] {
  return [...events.filter((e) => !isSample(e)), ...events.filter(isSample)];
}

/**
 * The map's card row: real events first, soonest first (date, then start time), then the samples
 * in the given order. A first visitor on the web lands on the map, so its first card should be the
 * next real night out, not a "Beispiel" dated today.
 */
export function mapCards<T extends Pick<HyveEvent, 'createdBy' | 'date' | 'start'>>(events: T[]): T[] {
  const soonest = (a: T, b: T) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);
  return [...events.filter((e) => !isSample(e)).sort(soonest), ...events.filter(isSample)];
}

/** How many rows the list's "Popular" section shows at least, when there are that many events. */
export const POPULAR_MIN = 3;

/**
 * The list's "Popular" section: the events marked popular (the samples have the mark; nobody sets
 * it on real events), filled up to `POPULAR_MIN` with the most saved other events, soonest first
 * on a tie. With real events only it used to say "Keine beliebten Events für diese Filter."
 */
export function popularEvents<T extends Pick<HyveEvent, 'date' | 'start' | 'likes'> & { popular?: boolean }>(
  events: T[],
  min = POPULAR_MIN,
): T[] {
  const marked = events.filter((e) => e.popular);
  if (marked.length >= min) return marked;
  const rest = events
    .filter((e) => !e.popular)
    .sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0) || `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
  return [...marked, ...rest.slice(0, min - marked.length)];
}
