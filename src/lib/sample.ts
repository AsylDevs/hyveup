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
