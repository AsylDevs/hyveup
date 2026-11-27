import { describe, expect, it } from '@jest/globals';

import { events } from '@/data/events';
import { isSample, realFirst, sampleTexts } from '@/lib/sample';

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
