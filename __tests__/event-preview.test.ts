import { describe, expect, it, jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const preview = require('../api/_event-preview');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const handler = require('../api/event-preview');

const ID = '860684ef-8681-b3b8-9e0f-07721fee2eab';
const ROOT = path.join(__dirname, '..');

const row = {
  id: ID,
  title: 'The Party',
  tagline: 'Die beste Party der Stadt',
  description: 'Lange Beschreibung',
  starts_on: '2026-11-28',
  start_time: '22:00:00',
  venue: 'Club N!',
  district: 'Schwabing',
  created_by: 'b7c1f7a2-0000-4000-8000-000000000001',
  deal: { type: 'drink', title: 'Freigetränk' },
  media: [
    { kind: 'image', url: 'events/abc/2.jpg', position: 1 },
    { kind: 'image', url: 'events/abc/1.jpg', position: 0 },
  ],
};

const okFetch = (rows: unknown) =>
  jest.fn(async () => ({ ok: true, json: async () => rows })) as unknown as typeof fetch;

const content = (html: string, key: string) =>
  new RegExp(`<meta (?:property|name)="${key.replace(/[.:]/g, '\\$&')}" content="([^"]*)"`).exec(html)?.[1];

describe('event link previews', () => {
  it('shows the event, its date, place, deal and first photo', async () => {
    const env = { EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co', EXPO_PUBLIC_SUPABASE_ANON_KEY: 'key' };
    const fetchMock = okFetch([row]);
    const { found, html } = await preview.buildEventPreview(ID, { env, fetch: fetchMock });
    expect(found).toBe(true);
    expect(content(html, 'og:title')).toBe('The Party · hyve up');
    expect(content(html, 'og:description')).toBe(
      'Sa, 28. Nov. · 22:00 Uhr · Club N!, Schwabing · Deal: Freigetränk · Die beste Party der Stadt',
    );
    expect(content(html, 'og:image')).toBe('https://example.supabase.co/storage/v1/object/public/event-media/events/abc/1.jpg');
    expect(content(html, 'og:url')).toBe(`https://hyveup.de/event/${ID}`);
    expect(content(html, 'og:image:width')).toBeUndefined();
    expect(html).toContain(`href="https://hyveup.de/event/${ID}?web=1"`);
    const [url, init] = (fetchMock as unknown as jest.Mock).mock.calls[0] as [string, { headers: Record<string, string> }];
    expect(url).toContain(`https://example.supabase.co/rest/v1/event_cards?id=eq.${ID}&select=`);
    expect(init.headers.apikey).toBe('key');
  });

  it('labels sample events and uses the hosted copy of the bundled photo', () => {
    const p = preview.eventPreview(
      { ...row, created_by: null, deal: null, media: [{ kind: 'image', url: 'bundled:party', position: 0 }] },
      'https://x.supabase.co',
    );
    expect(p.description.startsWith('Beispiel-Event · Sa, 28. Nov.')).toBe(true);
    expect(p.image).toBe('https://hyveup.de/og/party.jpg');
  });

  it('falls back to the generic card for unknown ids, errors and videos only', async () => {
    const generic = preview.GENERIC;
    for (const [id, fetchImpl] of [
      ['not-a-uuid', okFetch([row])],
      [ID, okFetch([])],
      [ID, jest.fn(async () => ({ ok: false, json: async () => ({}) }))],
      [ID, jest.fn(async () => { throw new Error('timeout'); })],
    ] as const) {
      const { found, html } = await preview.buildEventPreview(id, { env: {}, fetch: fetchImpl });
      expect(found).toBe(false);
      expect(content(html, 'og:title')).toBe(generic.title);
      expect(content(html, 'og:image')).toBe(generic.image);
    }
    const videoOnly = preview.eventPreview({ ...row, media: [{ kind: 'video', url: 'events/v.mp4' }] }, 'https://x');
    expect(videoOnly.image).toBe(generic.image);
    expect(videoOnly.imageWidth).toBe(1200);
  });

  it('escapes what organizers type', async () => {
    const evil = { ...row, title: '"><script>alert(1)</script>', tagline: "Tom's & Jerry's <b>" };
    const { html } = await preview.buildEventPreview(ID, { env: {}, fetch: okFetch([evil]) });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
    expect(content(html, 'og:title')).toBe('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt; · hyve up');
    expect(html).toContain('Tom&#39;s &amp; Jerry&#39;s &lt;b&gt;');
  });

  it('shortens long texts on a word boundary', () => {
    expect(preview.shorten('eins zwei drei vier fünf sechs', 16)).toBe('eins zwei drei…');
    expect(preview.shorten('  kurz  ', 10)).toBe('kurz');
    expect(preview.formatWhen('2026-12-31', null)).toBe('Do, 31. Dez.');
    expect(preview.formatWhen(null, '09:30:00')).toBe('09:30 Uhr');
  });

  it('answers with HTML that preview bots may cache', async () => {
    const original = global.fetch;
    global.fetch = okFetch([row]);
    try {
      const headers: Record<string, string> = {};
      const res = { statusCode: 0, setHeader: (k: string, v: string) => (headers[k] = v), end: jest.fn() };
      await handler({ query: { id: ID } }, res);
      expect(res.statusCode).toBe(200);
      expect(headers['Content-Type']).toBe('text/html; charset=utf-8');
      expect(headers['Cache-Control']).toContain('s-maxage=600');
      expect(String((res.end as jest.Mock).mock.calls[0][0])).toContain('The Party · hyve up');
    } finally {
      global.fetch = original;
    }
  });
});

describe('organizer and sign-up link previews', () => {
  const ORG = 'a1b2c3d4-0000-4000-8000-00000000000a';
  const env = { EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co/', EXPO_PUBLIC_SUPABASE_ANON_KEY: 'key' };
  const cards = [
    { ...row, organizer_name: 'Club N!', organizer_logo_url: 'org/logo.png' },
    { ...row, title: 'Techno Tuesday', starts_on: '2026-12-01', organizer_name: 'Club N!', organizer_logo_url: 'org/logo.png' },
  ];
  const now = new Date('2026-11-27T23:30:00Z'); // already 28 Nov in München

  it('lists the next events and shows the logo', async () => {
    const fetchMock = okFetch(cards);
    const { found, html } = await preview.buildOrganizerPreview(ORG, { env, fetch: fetchMock, now });
    expect(found).toBe(true);
    expect(content(html, 'og:title')).toBe('Club N! · hyve up');
    expect(content(html, 'og:description')).toBe(
      'Nächste Events in München: The Party (Sa, 28. Nov.), Techno Tuesday (Di, 1. Dez.)',
    );
    expect(content(html, 'og:image')).toBe('https://example.supabase.co/storage/v1/object/public/logos/org/logo.png');
    expect(content(html, 'og:url')).toBe(`https://hyveup.de/organizer/${ORG}`);
    expect(content(html, 'hyveup-preview')).toBe('organizer');
    expect(html).toContain(`href="https://hyveup.de/organizer/${ORG}?web=1"`);
    const [url] = (fetchMock as unknown as jest.Mock).mock.calls[0] as [string];
    expect(url).toContain(`https://example.supabase.co/rest/v1/event_cards?organizer_id=eq.${ORG}&starts_on=gte.2026-11-28&`);
  });

  it('falls back to the organizer row when nothing is coming up, and to an event photo without a logo', async () => {
    const fetchMock = jest.fn(async (url: string) => ({
      ok: true,
      json: async () => (url.includes('/organizers?') ? [{ name: 'Rote Sonne', logo_url: null }] : []),
    })) as unknown as typeof fetch;
    const { found, preview: p } = await preview.buildOrganizerPreview(ORG, { env, fetch: fetchMock, now });
    expect(found).toBe(true);
    expect(p.title).toBe('Rote Sonne · hyve up');
    expect(p.description).toBe('Events in München auf hyve up, mit Karte und Deals.');
    expect(p.image).toBe(preview.GENERIC.image);
    const photo = preview.organizerPreview('Lena', null, [{ ...row, media: [{ kind: 'image', url: 'bundled:party', position: 0 }] }], 'https://x');
    expect(photo.image).toBe('https://hyveup.de/og/party.jpg');
  });

  it('handles people who post events, sample organizers and bad ids', async () => {
    const person = `user:${ORG}`;
    const fetchMock = okFetch([{ ...row, organizer_name: 'Lena', organizer_logo_url: null }]);
    const { found } = await preview.buildOrganizerPreview(person, { env, fetch: fetchMock, now });
    expect(found).toBe(true);
    expect(((fetchMock as unknown as jest.Mock).mock.calls[0] as [string])[0]).toContain(`organizer_id=eq.user%3A${ORG}&`);
    const sample = preview.organizerPreview('Club N!', 'bundled:club-n', [{ ...row, created_by: null }], 'https://x');
    expect(sample.description.startsWith('Beispiel-Veranstalter · ')).toBe(true);
    expect(sample.image).toBe('https://hyveup.de/og/club-n.jpg');
    const bad = okFetch([]);
    const res = await preview.buildOrganizerPreview('1 or 1=1', { env, fetch: bad });
    expect(res.found).toBe(false);
    expect(bad).not.toHaveBeenCalled();
    const failing = jest.fn(async () => {
      throw new Error('timeout');
    }) as unknown as typeof fetch;
    expect((await preview.buildOrganizerPreview(ORG, { env, fetch: failing })).preview).toBe(preview.GENERIC);
  });

  it('gives the sign-up link its own card', async () => {
    const { html } = preview.buildVeranstalterPreview();
    expect(content(html, 'og:title')).toBe('hyve up für Veranstalter · Deine Events in München, kostenlos');
    expect(content(html, 'og:url')).toBe('https://hyveup.de/veranstalter');
    expect(html).toContain('href="https://hyveup.de/veranstalter?web=1"');
    const headers: Record<string, string> = {};
    const res = { statusCode: 0, setHeader: (k: string, v: string) => (headers[k] = v), end: jest.fn() };
    await handler({ query: { kind: 'veranstalter' } }, res);
    expect(String((res.end as jest.Mock).mock.calls[0][0])).toContain('hyve up für Veranstalter');
    expect(headers['Cache-Control']).toContain('s-maxage=600');
  });

  it('knows the date in München', () => {
    expect(preview.todayInMunich(new Date('2026-11-27T22:59:00Z'))).toBe('2026-11-27');
    expect(preview.todayInMunich(new Date('2026-11-27T23:00:00Z'))).toBe('2026-11-28');
  });
});

describe('vercel.json sends only preview bots to the function', () => {
  const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const rule = config.rewrites[0];
  const bot = new RegExp(rule.has[0].value);

  it('comes before the single-page catch-all and skips ?web=1', () => {
    expect(rule.source).toBe('/event/:id');
    expect(rule.destination).toBe('/api/event-preview?id=:id');
    expect(rule.missing).toEqual([{ type: 'query', key: 'web' }]);
    expect(config.rewrites[config.rewrites.length - 1]).toEqual({ source: '/:path*', destination: '/' });
  });

  it('does the same for organizer profiles and the sign-up link', () => {
    const [, organizer, signup] = config.rewrites;
    expect(organizer.source).toBe('/organizer/:id');
    expect(organizer.destination).toBe('/api/event-preview?kind=organizer&id=:id');
    expect(signup.source).toBe('/veranstalter');
    expect(signup.destination).toBe('/api/event-preview?kind=veranstalter');
    for (const r of [organizer, signup]) {
      expect(r.has).toEqual(rule.has);
      expect(r.missing).toEqual(rule.missing);
    }
  });

  it.each([
    'WhatsApp/2.23.20.0',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0',
    'TelegramBot (like TwitterBot)',
    'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)',
  ])('bot: %s', (ua) => expect(bot.test(ua)).toBe(true));

  it.each([
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  ])('person: %s', (ua) => expect(bot.test(ua)).toBe(false));

  it('ships the bundled photos the previews point to', () => {
    const build = fs.readFileSync(path.join(ROOT, 'scripts/vercel-build.sh'), 'utf8');
    for (const name of preview.BUNDLED_PHOTOS) {
      expect(fs.existsSync(path.join(ROOT, 'assets/images/events', `${name}.jpg`))).toBe(true);
      expect(build).toMatch(new RegExp(`for photo in [^;]*\\b${name}\\b`));
    }
  });
});
