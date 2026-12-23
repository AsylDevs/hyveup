import { describe, expect, it } from '@jest/globals';

import { events } from '@/data/events';
import { isSample, mapCards, realFirst, sampleTexts } from '@/lib/sample';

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
