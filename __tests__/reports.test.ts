import { describe, expect, it } from '@jest/globals';

import { reportMailto, reportReasons, withoutHidden } from '@/lib/reports';

describe('withoutHidden', () => {
  const events = [
    { id: 'a', organizer: { id: 'o1' } },
    { id: 'b', organizer: { id: 'o2' } },
    { id: 'c', organizer: { id: 'o2' } },
  ];

  it('keeps the same list when nothing is hidden', () => {
    expect(withoutHidden(events, {}, {})).toBe(events);
  });

  it('drops hidden events and those of blocked organizers', () => {
    expect(withoutHidden(events, { a: true }, {}).map((e) => e.id)).toEqual(['b', 'c']);
    expect(withoutHidden(events, {}, { o2: true }).map((e) => e.id)).toEqual(['a']);
  });
});

describe('reportMailto', () => {
  it('prefills subject and the details the terms ask for', () => {
    const url = reportMailto('team@example.com', { kind: 'event', name: 'The Party', link: 'https://hyveup.de/event/x' }, 'scam', 'Fake');
    expect(url.startsWith('mailto:team@example.com?subject=')).toBe(true);
    const body = decodeURIComponent(url.split('&body=')[1]);
    expect(body).toContain('Event: The Party');
    expect(body).toContain('Link: https://hyveup.de/event/x');
    expect(body).toContain(`Grund: ${reportReasons.find((r) => r.id === 'scam')!.label}`);
    expect(body).toContain('Fake');
  });
});
