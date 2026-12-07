import type { EventDraft } from '@/api/types';

/**
 * What "Von Website übernehmen" (team's "Event eintragen") says under the link: that the form was
 * filled in, and what still needs a look before saving.
 */
export function importNotes(draft: EventDraft, today: string): string[] {
  const notes: string[] = [];
  if (draft.partial) notes.push('Die Seite hat keine Event-Daten: nur Titel und Beschreibung übernommen. Datum, Zeit, Adresse und Preis bitte eintragen.');
  else notes.push('Übernommen. Bitte alles prüfen, bevor du speicherst.');
  if (draft.cancelled) notes.push('Achtung: Laut der Seite fällt das Event aus.');
  if (!draft.partial && !draft.date) notes.push('Kein Datum gefunden.');
  else if (draft.date && draft.date < today) notes.push('Das Datum ist schon vorbei, bitte ein kommendes wählen.');
  if (!draft.partial && !draft.start) notes.push('Keine Uhrzeit gefunden.');
  if (!draft.partial && !draft.address && !draft.venue) notes.push('Keine Adresse gefunden.');
  return notes;
}
