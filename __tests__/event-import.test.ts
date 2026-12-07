import { describe, expect, it } from '@jest/globals';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const imp = require('../api/_event-import');

const PAGE = 'https://www.example-club.de/events/winter-rave';

const ldPage = (data: unknown, extra = '') =>
  `<html><head><title>Winter Rave</title>${extra}<script type="application/ld+json">${JSON.stringify(data)}</script></head><body></body></html>`;

const EVENT = {
  '@context': 'https://schema.org',
  '@type': 'MusicEvent',
  name: 'Winter Rave &amp; Friends',
  startDate: '2026-12-19T22:00:00+01:00',
  endDate: '2026-12-20T05:00:00+01:00',
  description: '<p>Die ganze Nacht Techno.</p><p>Einlass ab 18.</p>',
  location: {
    '@type': 'Place',
    name: 'Club N!',
    address: { '@type': 'PostalAddress', streetAddress: 'Leopoldstraße 82', postalCode: '80802', addressLocality: 'München' },
  },
  offers: [
    { '@type': 'Offer', name: 'Vorverkauf', price: '12,50', priceCurrency: 'EUR' },
    { '@type': 'Offer', name: 'Abendkasse', price: 15, priceCurrency: 'EUR' },
  ],
};

describe('parseEventPage', () => {
  it('takes title, times in München, place, prices and category from schema.org Event data', () => {
    const draft = imp.parseEventPage(ldPage(EVENT), PAGE);
    expect(draft).toMatchObject({
      title: 'Winter Rave & Friends',
      description: 'Die ganze Nacht Techno.\nEinlass ab 18.',
      date: '2026-12-19',
      start: '22:00',
      end: '05:00',
      venue: 'Club N!',
      address: 'Leopoldstraße 82, 80802 München',
      prices: [
        { label: 'Vorverkauf', amount: 12.5 },
        { label: 'Abendkasse', amount: 15 },
      ],
      website: PAGE,
      category: 'party',
      partial: false,
      cancelled: false,
    });
  });

  it('converts UTC times to German time and finds the event inside a @graph', () => {
    const page = ldPage({
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebPage', name: 'Programm' },
        { '@type': ['Event'], name: 'Jazz Jam', startDate: '2027-07-01T17:30:00Z', location: 'Unterfahrt', isAccessibleForFree: true },
      ],
    });
    const draft = imp.parseEventPage(page, PAGE);
    expect(draft).toMatchObject({ title: 'Jazz Jam', date: '2027-07-01', start: '19:30', end: null, address: 'Unterfahrt', category: 'musik' });
    expect(draft.prices).toEqual([{ label: 'Eintritt', amount: 0 }]);
  });

  it('keeps local times without an offset and leaves out other currencies', () => {
    const draft = imp.parseEventPage(
      ldPage({ '@type': 'Event', name: 'Keramik-Workshop', startDate: '2026-12-12T14:00', offers: { price: '40', priceCurrency: 'USD' } }),
      PAGE,
    );
    expect(draft).toMatchObject({ date: '2026-12-12', start: '14:00', prices: [], category: 'bildung' });
  });

  it('falls back to the link preview when the page has no event data', () => {
    const html = '<html><head><meta property="og:title" content="Kellerjazz im Dezember"><meta name="description" content="Jeden Donnerstag live."></head></html>';
    expect(imp.parseEventPage(html, PAGE)).toMatchObject({ title: 'Kellerjazz im Dezember', description: 'Jeden Donnerstag live.', date: null, partial: true });
  });

  it('says so when there is nothing to take over', () => {
    expect(() => imp.parseEventPage('<html><body>Hallo</body></html>', PAGE)).toThrow('keine Event-Angaben');
  });

  it('skips broken JSON-LD blocks and marks cancelled events', () => {
    const html = `<script type="application/ld+json">{oops</script>${ldPage({ ...EVENT, eventStatus: 'https://schema.org/EventCancelled' })}`;
    expect(imp.parseEventPage(html, PAGE)).toMatchObject({ title: 'Winter Rave & Friends', cancelled: true });
  });
});

describe('address checks', () => {
  it('refuses private, loopback and odd addresses', () => {
    for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.0.1', '172.20.0.1', '169.254.169.254', '100.64.0.1', '::1', 'fd00::1', '::ffff:127.0.0.1']) {
      expect(imp.isPrivateAddress(ip)).toBe(true);
    }
    expect(imp.isPrivateAddress('76.76.21.21')).toBe(false);
    expect(imp.isPrivateAddress('2a00:1450:4001:80b::2003')).toBe(false);
  });

  it('only takes public http(s) links on the usual ports', () => {
    expect(imp.checkUrl('example-club.de/events').toString()).toBe('https://example-club.de/events');
    for (const bad of ['', 'ftp://example.de/x', 'http://localhost/', 'http://127.0.0.1/', 'https://example.de:8080/', 'https://user:pw@example.de/', 'http://intranet/']) {
      expect(() => imp.checkUrl(bad)).toThrow();
    }
  });
});

describe('importEvent', () => {
  const team = async () => new Response('[]', { status: 200 });
  const notTeam = async () => new Response('{"code":"42501"}', { status: 403 });
  const publicDns = async () => [{ address: '93.184.216.34', family: 4 }];

  it('refuses everyone but the team, before fetching anything', async () => {
    let fetched = false;
    const fetch = async () => {
      fetched = true;
      return new Response('');
    };
    const res = await imp.importEvent({ token: 'x', url: PAGE }, { supabaseFetch: notTeam, fetch, lookup: publicDns });
    expect(res).toEqual({ status: 403, body: { error: 'Nur für das hyve up Team.' } });
    expect((await imp.importEvent({ token: '', url: PAGE }, { supabaseFetch: team, fetch, lookup: publicDns })).status).toBe(403);
    expect(fetched).toBe(false);
  });

  it('returns the draft for the team', async () => {
    const fetch = async () => new Response(ldPage(EVENT), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
    const res = await imp.importEvent({ token: 't', url: PAGE }, { supabaseFetch: team, fetch, lookup: publicDns });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: 'Winter Rave & Friends', date: '2026-12-19' });
  });

  it('does not follow a redirect into a private network', async () => {
    const fetch = async () => new Response('', { status: 302, headers: { location: 'http://169.254.169.254/latest/meta-data' } });
    const res = await imp.importEvent({ token: 't', url: PAGE }, { supabaseFetch: team, fetch, lookup: publicDns });
    expect(res.status).toBe(400);
  });

  it('refuses host names that point into a private network', async () => {
    const res = await imp.importEvent({ token: 't', url: PAGE }, { supabaseFetch: team, fetch: async () => new Response(''), lookup: async () => [{ address: '10.0.0.5', family: 4 }] });
    expect(res).toEqual({ status: 400, body: { error: 'Diese Seite können wir nicht öffnen.' } });
  });

  it('turns page errors into German messages', async () => {
    const fetch = async () => new Response('nope', { status: 404, headers: { 'content-type': 'text/html' } });
    const res = await imp.importEvent({ token: 't', url: PAGE }, { supabaseFetch: team, fetch, lookup: publicDns });
    expect(res).toEqual({ status: 502, body: { error: 'Die Seite hat mit Fehler 404 geantwortet.' } });
  });
});

describe('importNotes', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { importNotes } = require('../src/lib/eventImport');
  const draft = {
    title: 'Jazz',
    description: '',
    date: '2026-12-19',
    start: '20:00',
    end: null,
    venue: 'Unterfahrt',
    address: '',
    prices: [],
    website: PAGE,
    category: null,
    cancelled: false,
    partial: false,
  };

  it('asks for a check, and names what is missing or wrong', () => {
    expect(importNotes(draft, '2026-12-07')).toEqual(['Übernommen. Bitte alles prüfen, bevor du speicherst.']);
    expect(importNotes({ ...draft, date: '2026-11-01', start: null, venue: '', cancelled: true }, '2026-12-07')).toEqual([
      'Übernommen. Bitte alles prüfen, bevor du speicherst.',
      'Achtung: Laut der Seite fällt das Event aus.',
      'Das Datum ist schon vorbei, bitte ein kommendes wählen.',
      'Keine Uhrzeit gefunden.',
      'Keine Adresse gefunden.',
    ]);
    expect(importNotes({ ...draft, partial: true, date: null, start: null }, '2026-12-07')[0]).toMatch(/keine Event-Daten/);
  });
});
