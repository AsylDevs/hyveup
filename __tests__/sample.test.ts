import { describe, expect, it } from '@jest/globals';

import { events } from '@/data/events';
import { isSample, sampleTexts } from '@/lib/sample';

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
