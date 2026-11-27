import { formatDate, type HyveEvent } from '@/data/events';

/** The event's own page; shared links show a preview card with its title, date and photo. */
export function eventLink(event: Pick<HyveEvent, 'id'>): string {
  return `https://hyveup.de/event/${encodeURIComponent(event.id)}`;
}

/** What "Teilen" sends (event page and Entdecke): one line about the event, then its link. */
export function eventShareText(event: Pick<HyveEvent, 'id' | 'title' | 'date' | 'start' | 'venue'>): string {
  return `${event.title} – ${formatDate(event.date)}, ${event.start} Uhr @ ${event.venue}\n${eventLink(event)}`;
}
