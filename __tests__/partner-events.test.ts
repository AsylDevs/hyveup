// The list of partner events (scripts/partner-events/) and the migration made from it.

import { describe, expect, it } from '@jest/globals';

/* eslint-disable @typescript-eslint/no-require-imports */
const { eventId, newEvents, problems, toSql } = require('../scripts/partner-events/build');
const data = require('../scripts/partner-events/events.json');

const event = { date: '2027-01-11', start: '20:30', title: 'Session', category: 'musik', description: 'Offene Session.', cover: 'concert' };
const organizer = {
  name: 'Testwerkstatt',
  email: 'info@example.org',
  address: null,
  permission: 'Ja, 1.1.',
  source: 'https://example.org/programm',
  place: { venue: 'Testwerkstatt', district: '', address: 'Teststraße 7', latitude: 48.13, longitude: 11.57 },
  events: [event],
};
const options = { today: '2027-01-01', known: [] as string[] };

describe('partner events', () => {
  it('has only complete events for organizers without a hold', () => {
    for (const o of data.organizers.filter((x: { hold?: string }) => !x.hold)) {
      for (const e of o.events) expect([o.name, e.title, problems(o, e)]).toEqual([o.name, e.title, []]);
    }
  });

  it('leaves out held organizers, past events and events already written', () => {
    expect(newEvents({ organizers: [organizer] }, options)).toHaveLength(1);
    expect(newEvents({ organizers: [{ ...organizer, hold: 'wartet' }] }, options)).toEqual([]);
    expect(newEvents({ organizers: [organizer] }, { ...options, today: '2027-01-12' })).toEqual([]);
    expect(newEvents({ organizers: [organizer] }, { ...options, known: [eventId(organizer.name, event)] })).toEqual([]);
  });

  it('refuses an organizer without permission and an event without a time', () => {
    expect(() => newEvents({ organizers: [{ ...organizer, permission: '' }] }, options)).toThrow('permission');
    expect(() => newEvents({ organizers: [{ ...organizer, events: [{ ...event, start: null }] }] }, options)).toThrow('start');
  });

  it('links to the event page, else to the programme, and writes one insert-only call', () => {
    const [row] = newEvents({ organizers: [organizer] }, options);
    expect(row.website).toBe('https://example.org/programm');
    const sql = toSql([row]);
    expect(sql).toContain('select public.add_partner_events(');
    expect(sql).not.toMatch(/\b(delete|update|drop|truncate)\b/i);
  });
});
