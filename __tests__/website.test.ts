import { describe, expect, it } from '@jest/globals';

import { isOpenableWebsite, normalizeWebsite, websiteLabel, WEBSITE_INVALID } from '@/lib/website';

describe('normalizeWebsite', () => {
  it('keeps an empty field empty', () => {
    expect(normalizeWebsite('  ')).toEqual({ url: null });
  });

  it('adds https:// when the scheme is missing', () => {
    expect(normalizeWebsite('club-n.de/tickets')).toEqual({ url: 'https://club-n.de/tickets' });
    expect(normalizeWebsite(' www.eventim.de ')).toEqual({ url: 'https://www.eventim.de' });
  });

  it('keeps http and https links as typed', () => {
    expect(normalizeWebsite('https://www.instagram.com/p/abc?x=1')).toEqual({ url: 'https://www.instagram.com/p/abc?x=1' });
    expect(normalizeWebsite('http://feierwerk.de')).toEqual({ url: 'http://feierwerk.de' });
  });

  it('refuses other schemes, spaces and things that are no address', () => {
    for (const text of ['javascript:alert(1)', 'mailto:a@b.de', 'data:text/html,x', 'club n', 'tickets', 'https://', 'ftp://x.de']) {
      expect(normalizeWebsite(text)).toEqual({ error: WEBSITE_INVALID });
    }
    expect(normalizeWebsite(`https://x.de/${'a'.repeat(500)}`)).toEqual({ error: expect.stringContaining('zu lang') });
  });
});

describe('opening and showing a link', () => {
  it('opens only http(s) links', () => {
    expect(isOpenableWebsite('https://x.de')).toBe(true);
    expect(isOpenableWebsite('javascript:alert(1)')).toBe(false);
    expect(isOpenableWebsite(undefined)).toBe(false);
  });

  it('shows the host without www', () => {
    expect(websiteLabel('https://www.eventim.de/event/abc')).toBe('eventim.de');
    expect(websiteLabel('http://Feierwerk.de:8080/x')).toBe('feierwerk.de');
  });
});
