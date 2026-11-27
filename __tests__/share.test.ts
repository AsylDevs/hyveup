import { describe, expect, it } from '@jest/globals';

import { events } from '@/data/events';
import { eventLink, eventShareText } from '@/lib/share';

describe('sharing an event', () => {
  it('ends with the link to the event page', () => {
    const party = events.find((e) => e.id === 'the-party')!;
    const text = eventShareText(party);
    expect(text.startsWith('The Party – ')).toBe(true);
    expect(text.endsWith('\nhttps://hyveup.de/event/the-party')).toBe(true);
  });

  it('keeps odd ids inside the link', () => {
    expect(eventLink({ id: 'a b/c' })).toBe('https://hyveup.de/event/a%20b%2Fc');
  });
});
