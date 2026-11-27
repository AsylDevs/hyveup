import type { HyveEvent } from '@/data/events';
import { addDays } from '@/lib/upcoming';
import { endsNextDay } from '@/lib/schedule';
import { eventLink } from '@/lib/share';

/**
 * "In Kalender eintragen" on the event page: the event as an iCalendar file (web, iOS) or a
 * Google Calendar link (Android). Times are München time (Europe/Berlin, with its own VTIMEZONE so
 * every calendar app places them right, summer time included). An event without an end gets three
 * hours, like the end Erstelle suggests; an end before the start is the next day.
 */

type CalendarEvent = Pick<HyveEvent, 'id' | 'title' | 'tagline' | 'date' | 'start' | 'end' | 'venue' | 'address'>;

const TZ = 'Europe/Berlin';

/** Start and end as local "YYYYMMDDTHHMMSS" (München time). */
export function eventTimes(event: Pick<CalendarEvent, 'date' | 'start' | 'end'>): { start: string; end: string } {
  const start = event.start || '00:00';
  let endDay = event.date;
  let end = event.end;
  if (!end) {
    const [h, m] = start.split(':').map(Number);
    const total = h * 60 + m + 180;
    end = `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    if (total >= 24 * 60) endDay = addDays(event.date, 1);
  } else if (endsNextDay(start, end)) {
    endDay = addDays(event.date, 1);
  }
  const stamp = (day: string, time: string) => `${day.replace(/-/g, '')}T${time.replace(':', '')}00`;
  return { start: stamp(event.date, start), end: stamp(endDay, end) };
}

/** Escapes a TEXT value (RFC 5545 3.3.11). */
function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Folds a content line at 75 octets (UTF-8), never inside a character. */
function fold(line: string): string {
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const char of line) {
    const code = char.codePointAt(0)!;
    const size = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + size > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

function utcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Where it is: "Venue, address" (the address alone when it already starts with the venue). */
export function eventLocation(event: Pick<CalendarEvent, 'venue' | 'address'>): string {
  if (!event.venue) return event.address;
  if (!event.address) return event.venue;
  if (event.address.startsWith(event.venue)) return event.address;
  return `${event.venue}, ${event.address}`;
}

function description(event: CalendarEvent): string {
  return [event.tagline, `Auf hyve up: ${eventLink(event)}`].filter(Boolean).join('\n\n');
}

/** The event as an .ics file (one VEVENT, CRLF line ends). */
export function eventIcs(event: CalendarEvent, now = new Date()): string {
  const { start, end } = eventTimes(event);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//hyve up//hyveup.de//DE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    `TZID:${TZ}`,
    'BEGIN:DAYLIGHT',
    'TZOFFSETFROM:+0100',
    'TZOFFSETTO:+0200',
    'TZNAME:CEST',
    'DTSTART:19700329T020000',
    'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
    'END:DAYLIGHT',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0200',
    'TZOFFSETTO:+0100',
    'TZNAME:CET',
    'DTSTART:19701025T030000',
    'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${escapeText(event.id)}@hyveup.de`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART;TZID=${TZ}:${start}`,
    `DTEND;TZID=${TZ}:${end}`,
    `SUMMARY:${escapeText(event.title)}`,
    `LOCATION:${escapeText(eventLocation(event))}`,
    `DESCRIPTION:${escapeText(description(event))}`,
    `URL:${eventLink(event)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** "the-party.ics": a safe file name from the title. */
export function icsFileName(event: Pick<CalendarEvent, 'title'>): string {
  const slug = event.title
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return `${slug || 'event'}.ics`;
}

/** Google Calendar's "new event" page with everything filled in (opens the app on Android). */
export function googleCalendarUrl(event: CalendarEvent): string {
  const { start, end } = eventTimes(event);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${start}/${end}`,
    ctz: TZ,
    location: eventLocation(event),
    details: description(event),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
