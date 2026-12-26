import { describe, expect, it } from '@jest/globals';

import { events } from '@/data/events';
import { isSample, mapCards, popularEvents, realFirst, sampleTexts } from '@/lib/sample';

describe('sample events', () => {
  it('treats the bundled demo events as samples', () => {
    expect(events.length).toBeGreaterThan(0);
    expect(events.every(isSample)).toBe(true);
  });

  it('treats posted events as real', () => {
    expect(isSample({ createdBy: 'user-1' })).toBe(false);
    expect(isSample({ createdBy: undefined })).toBe(true);
  });

  it('says plainly that sample events and deals are not real', () => {
    expect(sampleTexts.body).toContain('findet nicht statt');
    expect(sampleTexts.deal).toContain('gilt dieser Code nicht');
  });
});

describe('realFirst', () => {
  it('puts posted events before the samples and keeps the order otherwise', () => {
    const list = [{ id: 's1' }, { id: 'r1', createdBy: 'a' }, { id: 's2' }, { id: 'r2', createdBy: 'b' }];
    expect(realFirst(list).map((e) => e.id)).toEqual(['r1', 'r2', 's1', 's2']);
    expect(realFirst([])).toEqual([]);
  });
});

describe('mapCards', () => {
  it('puts real events first, soonest first, and keeps the samples in their order', () => {
    const list = [
      { id: 's1', date: '2026-12-23', start: '18:00' },
      { id: 'r-late', createdBy: 'a', date: '2027-01-16', start: '19:00' },
      { id: 's2', date: '2026-12-24', start: '22:00' },
      { id: 'r-evening', createdBy: 'b', date: '2027-01-02', start: '21:00' },
      { id: 'r-noon', createdBy: 'c', date: '2027-01-02', start: '12:00' },
    ];
    expect(mapCards(list).map((e) => e.id)).toEqual(['r-noon', 'r-evening', 'r-late', 's1', 's2']);
    expect(list[1].id).toBe('r-late');
    expect(mapCards([])).toEqual([]);
  });
});

describe('popularEvents', () => {
  const ev = (id: string, likes: number, date: string, start: string, popular = false) => ({ id, likes, date, start, popular });

  it('keeps the marked events when there are enough', () => {
    const list = [ev('a', 1, '2027-01-08', '20:00', true), ev('b', 9, '2027-01-08', '19:00'), ev('c', 2, '2027-01-09', '20:00', true), ev('d', 0, '2027-01-10', '20:00', true)];
    expect(popularEvents(list).map((e) => e.id)).toEqual(['a', 'c', 'd']);
  });

  it('fills up with the most saved events, soonest first on a tie', () => {
    const list = [ev('late', 0, '2027-01-16', '19:00'), ev('saved', 4, '2027-01-20', '20:00'), ev('soon', 0, '2027-01-08', '18:30'), ev('noon', 0, '2027-01-08', '12:00'), ev('marked', 0, '2027-01-30', '20:00', true)];
    expect(popularEvents(list).map((e) => e.id)).toEqual(['marked', 'saved', 'noon']);
    expect(popularEvents(list.slice(0, 2)).map((e) => e.id)).toEqual(['saved', 'late']);
    expect(popularEvents([])).toEqual([]);
  });
});
