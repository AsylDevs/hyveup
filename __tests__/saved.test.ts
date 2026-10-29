import { describe, expect, it } from '@jest/globals';

import { events as sample, type HyveEvent } from '@/data/events';
import { likeCount, savedLists } from '@/lib/saved';

const event = (id: string, date: string, start = '20:00', organizer = 'org-a'): HyveEvent => ({
  ...sample[0],
  id,
  date,
  start,
  organizer: { ...sample[0].organizer, id: organizer },
});

describe('likeCount', () => {
  it('counts this person once', () => {
    expect(likeCount(10, false, false)).toBe(10);
    expect(likeCount(10, true, false)).toBe(11);
    // The backend's count already has the save.
    expect(likeCount(11, true, true)).toBe(11);
    // Unsaved since the count loaded.
    expect(likeCount(11, false, true)).toBe(10);
    expect(likeCount(0, false, true)).toBe(0);
  });
});

describe('savedLists', () => {
  const a = event('a', '2026-11-07', '22:00');
  const b = event('b', '2026-11-07', '19:00');
  const c = event('c', '2026-11-01', '20:00', 'org-blocked');
  const known = { a, b, c, gone: null };

  it('lists saved events earliest first and asks for the unknown ones', () => {
    const { events, missing } = savedLists(known, { a: true, b: true, x: true, gone: true, off: false }, {}, {}, {});
    expect(events.map((e) => e.id)).toEqual(['b', 'a']);
    expect(missing).toEqual(['x']);
  });

  it('leaves out hidden events and blocked organizers', () => {
    const { events } = savedLists(known, { a: true, b: true, c: true }, {}, { a: true }, { 'org-blocked': true });
    expect(events.map((e) => e.id)).toEqual(['b']);
  });

  it('lists vouchers by event date, unknown events last', () => {
    const claim = (eventId: string, claimedAt: string) => ({ eventId, code: `CODE-${eventId}`, claimedAt });
    const { vouchers, missing } = savedLists(
      known,
      {},
      { a: claim('a', '2026-10-01'), c: claim('c', '2026-10-02'), y: claim('y', '2026-10-03'), z: claim('z', '2026-10-04') },
      {},
      {},
    );
    expect(vouchers.map((v) => v.claim.eventId)).toEqual(['c', 'a', 'z', 'y']);
    expect(vouchers[0].event?.id).toBe('c');
    expect(missing).toEqual(['y', 'z']);
  });
});
