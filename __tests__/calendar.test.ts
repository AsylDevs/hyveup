import { describe, expect, it } from '@jest/globals';

import { eventIcs, eventLocation, eventTimes, googleCalendarUrl, icsFileName } from '@/lib/calendar';

const party = {
  id: 'the-party',
  title: 'The Party; Vol. 2, Ü18',
  tagline: 'Techno bis zum Morgen',
  date: '2026-12-31',
  start: '22:00',
  end: '05:00',
  venue: 'Club N!',
  address: 'Nymphenburger Str. 1, 80335 München',
};

describe('calendar', () => {
  it('puts an end before the start on the next day (also across the year)', () => {
    expect(eventTimes(party)).toEqual({ start: '20261231T220000', end: '20270101T050000' });
    expect(eventTimes({ date: '2026-12-05', start: '18:00', end: '21:30' })).toEqual({ start: '20261205T180000', end: '20261205T213000' });
  });

  it('gives an event without an end three hours', () => {
    expect(eventTimes({ date: '2026-12-05', start: '19:30', end: '' })).toEqual({ start: '20261205T193000', end: '20261205T223000' });
    expect(eventTimes({ date: '2026-12-05', start: '23:00', end: '' })).toEqual({ start: '20261205T230000', end: '20261206T020000' });
  });

  it('writes a valid iCalendar file in München time', () => {
    const ics = eventIcs(party, new Date('2026-11-27T01:00:00Z'));
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('TZID:Europe/Berlin');
    expect(ics).toContain('DTSTART;TZID=Europe/Berlin:20261231T220000');
    expect(ics).toContain('DTEND;TZID=Europe/Berlin:20270101T050000');
    expect(ics).toContain('DTSTAMP:20261127T010000Z');
    expect(ics).toContain('UID:the-party@hyveup.de');
    expect(ics).toContain('SUMMARY:The Party\\; Vol. 2\\, Ü18');
    expect(ics).toContain('URL:https://hyveup.de/event/the-party');
    // No bare LF, and every line at most 75 bytes.
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    for (const line of ics.split('\r\n')) expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
  });

  it('folds long lines without splitting a character', () => {
    const ics = eventIcs({ ...party, tagline: 'Ü'.repeat(100) });
    const unfolded = ics.replace(/\r\n /g, '');
    expect(unfolded).toContain(`DESCRIPTION:${'Ü'.repeat(100)}\\n\\nAuf hyve up: https://hyveup.de/event/the-party`);
  });

  it('names the place once', () => {
    expect(eventLocation(party)).toBe('Club N!, Nymphenburger Str. 1, 80335 München');
    expect(eventLocation({ venue: 'Club N!', address: 'Club N!, Nymphenburger Str. 1' })).toBe('Club N!, Nymphenburger Str. 1');
    expect(eventLocation({ venue: '', address: 'Marienplatz' })).toBe('Marienplatz');
  });

  it('makes a safe file name', () => {
    expect(icsFileName(party)).toBe('the-party-vol-2-ue18.ics');
    expect(icsFileName({ title: '🎉' })).toBe('event.ics');
  });

  it('fills Google Calendar', () => {
    const url = new URL(googleCalendarUrl(party));
    expect(url.searchParams.get('action')).toBe('TEMPLATE');
    expect(url.searchParams.get('dates')).toBe('20261231T220000/20270101T050000');
    expect(url.searchParams.get('ctz')).toBe('Europe/Berlin');
    expect(url.searchParams.get('text')).toBe(party.title);
  });
});
