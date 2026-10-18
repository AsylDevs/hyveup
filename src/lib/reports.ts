import type { ReportReason } from '@/api/types';

/** Reasons offered in the "Melden" sheet, in this order. */
export const reportReasons: { id: ReportReason; label: string }[] = [
  { id: 'misleading', label: 'Falsche oder irreführende Angaben' },
  { id: 'scam', label: 'Betrug oder Spam' },
  { id: 'offensive', label: 'Beleidigend, hasserfüllt oder anstößig' },
  { id: 'illegal', label: 'Rechtswidrig oder gefährlich' },
  { id: 'minors', label: 'Jugendschutz (z. B. Alkohol für Minderjährige)' },
  { id: 'other', label: 'Etwas anderes' },
];

export const REPORT_DETAILS_MAX = 1000;
export const REPORT_TARGET_GONE = 'Diesen Inhalt gibt es nicht mehr.';
export const REPORT_LIMIT = 'Du hast heute schon viele Meldungen geschickt. Bitte schreib uns per E-Mail.';

/** Prefilled e-mail for people who aren't signed in (Nutzungsbedingungen section 7 asks for these details). */
export function reportMailto(
  email: string,
  target: { kind: 'event' | 'organizer'; name: string; link: string },
  reason?: ReportReason,
  details?: string,
) {
  const what = target.kind === 'event' ? 'Event' : 'Veranstalter';
  const label = reportReasons.find((r) => r.id === reason)?.label;
  const body = [
    `${what}: ${target.name}`,
    `Link: ${target.link}`,
    `Grund: ${label ?? ''}`,
    '',
    'Was ist das Problem?',
    details?.trim() ?? '',
    '',
    'Mein Name:',
  ].join('\n');
  return `mailto:${email}?subject=${encodeURIComponent(`Meldung: ${what} „${target.name}“`)}&body=${encodeURIComponent(body)}`;
}

/** Events without hidden ones and without those of blocked organizers. */
export function withoutHidden<T extends { id: string; organizer: { id: string } }>(
  events: T[],
  hidden: Record<string, boolean>,
  blocked: Record<string, boolean>,
): T[] {
  if (!Object.keys(hidden).length && !Object.keys(blocked).length) return events;
  return events.filter((e) => !hidden[e.id] && !blocked[e.organizer.id]);
}
