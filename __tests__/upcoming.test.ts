import { describe, expect, it } from '@jest/globals';

import { createMockBackend } from '@/api/mock';
import { events } from '@/data/events';
import { isoDay } from '@/lib/schedule';
import { addDays, daysBetween, hasEnded, rebaseSamples, upcoming } from '@/lib/upcoming';

const at = (day: string, time: string) => {
  const [y, m, d] = day.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
};

describe('days', () => {
  it('adds days across months, years and the clock change', () => {
    expect(addDays('2025-01-24', 3)).toBe('2025-01-27');
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2025-01-24', '2026-11-01')).toBe(646);
    expect(daysBetween('2026-11-01', '2026-10-31')).toBe(-1);
  });
});

describe('hasEnded', () => {
  const evening = { date: '2026-11-06', start: '18:00', end: '23:00' };
  const night = { date: '2026-11-06', start: '22:00', end: '04:00' };

  it('is false until the end time', () => {
    expect(hasEnded(evening, at('2026-11-06', '22:59'))).toBe(false);
    expect(hasEnded(evening, at('2026-11-06', '23:00'))).toBe(true);
  });

  it('counts an end before the start as the next morning', () => {
    expect(hasEnded(night, at('2026-11-07', '03:30'))).toBe(false);
    expect(hasEnded(night, at('2026-11-07', '04:00'))).toBe(true);
  });

  it('keeps an event without an end time for the whole day', () => {
    expect(hasEnded({ ...evening, end: '' }, at('2026-11-06', '23:59'))).toBe(false);
    expect(hasEnded({ ...evening, end: '' }, at('2026-11-07', '00:00'))).toBe(true);
  });

  it('keeps only what is not over', () => {
    const list = [evening, night, { date: '2026-11-05', start: '10:00', end: '12:00' }];
    expect(upcoming(list, at('2026-11-06', '23:30'))).toEqual([night]);
  });
});

describe('rebaseSamples', () => {
  it('moves the earliest sample event to today and keeps the gaps', () => {
    const now = at('2026-11-01', '02:00');
    const moved = rebaseSamples(events, now);
    const first = moved.reduce((min, e) => (e.date < min ? e.date : min), moved[0].date);
    expect(first).toBe('2026-11-01');
    moved.forEach((e, i) => expect(daysBetween(events[i].date, e.date)).toBe(646));
    expect(upcoming(moved, now)).toHaveLength(events.length);
    // The sample data itself is unchanged (the database seed is generated from it).
    expect(events.find((e) => e.id === 'the-party')?.date).toBe('2025-01-25');
  });
});

describe('mock backend', () => {
  it('lists the sample events in the coming days and hides own events that are over', async () => {
    const api = createMockBackend();
    const list = await api.events.list();
    // All of them, except late in the evening when today's sample event is over.
    expect(list.length).toBe(upcoming(rebaseSamples(events)).length);
    expect(list.length).toBeGreaterThanOrEqual(events.length - 1);
    expect(list.every((e) => e.date >= isoDay(new Date()))).toBe(true);
    expect((await api.events.get('the-party'))?.date).toBe(list.find((e) => e.id === 'the-party')?.date);

    await api.auth.signIn('info@club-n.de', 'secret1');
    const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, ...fields } = events[0];
    const past = await api.events.create({ ...fields, title: 'Vorgestern', date: addDays(isoDay(new Date()), -2) });
    expect((await api.events.list()).map((e) => e.id)).not.toContain(past.id);
    // The organizer still sees it on its profile, and its page still opens.
    expect((await api.events.list({ organizerId: 'n-club' })).map((e) => e.id)).toContain(past.id);
    expect(await api.events.get(past.id)).not.toBeNull();
  });
});
