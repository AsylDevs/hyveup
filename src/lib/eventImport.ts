import type { EventDraft } from '@/api/types';
import { shortDays, toDate } from '@/lib/schedule';

/**
 * What "Von Website übernehmen" (team's "Event eintragen") says under the link: that the form was
 * filled in, and what still needs a look before saving.
 */
export function importNotes(draft: EventDraft, today: string): string[] {
  const notes: string[] = [];
  const fromText = draft.partial && !!(draft.date || draft.start || draft.venue || draft.address || draft.prices.length);
  if (fromText) notes.push('Die Seite hat keine Event-Daten: Datum, Ort und Preise aus dem Seitentext gelesen. Bitte besonders genau prüfen.');
  else if (draft.partial) notes.push('Die Seite hat keine Event-Daten: nur Titel und Beschreibung übernommen. Datum, Zeit, Adresse und Preis bitte eintragen.');
  else notes.push('Übernommen. Bitte alles prüfen, bevor du speicherst.');
  const checkMissing = !draft.partial || fromText;
  if (draft.cancelled) notes.push('Achtung: Laut der Seite fällt das Event aus.');
  if (checkMissing && !draft.date) notes.push('Kein Datum gefunden.');
  else if (draft.date && draft.date < today) notes.push('Das Datum ist schon vorbei, bitte ein kommendes wählen.');
  if (checkMissing && !draft.start) notes.push('Keine Uhrzeit gefunden.');
  if (checkMissing && !draft.address && !draft.venue) notes.push('Keine Adresse gefunden.');
  return notes;
}

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

/** "Sa 19.12. · Winterjazz im Keller" for an event of a calendar page (long titles shortened). */
export function choiceLabel(draft: EventDraft) {
  const day = draft.date ? `${WEEKDAYS[toDate(draft.date).getDay()]} ${shortDays([draft.date])}` : '';
  const title = draft.title.length > 32 ? `${draft.title.slice(0, 31).trimEnd()}…` : draft.title;
  return day ? `${day} · ${title}` : title;
}
