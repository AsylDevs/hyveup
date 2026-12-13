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

  it('offers the page picture as a link: schema.org image first, else the link preview', () => {
    expect(imp.parseEventPage(ldPage({ ...EVENT, image: ['/img/rave.jpg', 'https://cdn.example.de/b.jpg'] }), PAGE).image).toBe('https://www.example-club.de/img/rave.jpg');
    expect(imp.parseEventPage(ldPage({ ...EVENT, image: { '@type': 'ImageObject', url: 'https://cdn.example.de/a.webp' } }), PAGE).image).toBe('https://cdn.example.de/a.webp');
    const og = '<meta property="og:image" content="https://cdn.example.de/og.jpg?w=1200&amp;h=630"><meta property="og:image:width" content="1200">';
    expect(imp.parseEventPage(ldPage(EVENT, og), PAGE).image).toBe('https://cdn.example.de/og.jpg?w=1200&h=630');
    const plainPage = `<html><head><meta property="og:title" content="Kellerjazz">${og}</head></html>`;
    expect(imp.parseEventPage(plainPage, PAGE).image).toBe('https://cdn.example.de/og.jpg?w=1200&h=630');
    expect(imp.parseEventPage(ldPage({ ...EVENT, image: 'javascript:alert(1)' }), PAGE).image).toBeNull();
    expect(imp.parseEventPage(ldPage(EVENT), PAGE).image).toBeNull();
  });

  // Rebuilt from what yesticket.org showed on 8 Dec 2026 (Bake This sells its shows there): no
  // schema.org data, but the link preview and the visible lines carry date, times, place and prices.
  const yesticket = (ogTitle: string, dateLine: string, prices: string[]) =>
    `<html><head><title>Tickets bestellen</title><meta property="og:title" content="${ogTitle}"><meta property="og:description" content="Jetzt Tickets online bestellen."></head>` +
    `<body><script>var x = "01.01.2020, 10:00 Uhr";</script><h1>Show</h1><div class="date"><span>${dateLine}</span></div>` +
    '<div>Doors to the theater open at 19:30!</div><div class="address"><div>Feilitzschstr. 12</div><div>80802 München, Bayern, Deutschland</div></div>' +
    prices.map((p) => `<div class="price">${p}</div>`).join('') +
    '<footer><p>Weitere Termine: 17.12.2026, 20:00 Uhr</p></footer></body></html>';

  it('reads date, times, place, address and prices from the text of an English yesticket page', () => {
    const html = yesticket(
      'Holiday Musical Improv Show and Carol Sing-Along on the Dec 8, 2026 in Heppel &amp; Ettlich in München.',
      'Dec 8, 2026, 8:00pm - 9:45pm | Heppel &amp; Ettlich, München',
      ['Pre-sales  22.00 EUR', 'Pre-sales  16.00 EUR', 'ticket  90.00 EUR'],
    );
    expect(imp.parseEventPage(html, PAGE)).toEqual({
      title: 'Holiday Musical Improv Show and Carol Sing-Along',
      description: 'Jetzt Tickets online bestellen.',
      date: '2026-12-08',
      start: '20:00',
      end: '21:45',
      venue: 'Heppel & Ettlich',
      address: 'Feilitzschstr. 12, 80802 München',
      prices: [
        { label: 'Vorverkauf', amount: 22 },
        { label: 'Vorverkauf', amount: 16 },
        { label: 'ticket', amount: 90 },
      ],
      website: PAGE,
      category: 'kultur',
      cancelled: false,
      image: null,
      partial: true,
    });
  });

  it('reads the German yesticket page and ignores dates in scripts', () => {
    const html = yesticket(
      'Jazz Noir - A Jazz Infused Improvised Comedy am 28.01.2027 im Heppel &amp; Ettlich in München',
      '28.01.2027, 20:00 - 21:45 Uhr | Heppel &amp; Ettlich, München',
      ['Vorverkauf: 16,00 €'],
    );
    expect(imp.parseEventPage(html, PAGE)).toMatchObject({
      title: 'Jazz Noir - A Jazz Infused Improvised Comedy',
      date: '2027-01-28',
      start: '20:00',
      end: '21:45',
      venue: 'Heppel & Ettlich',
      prices: [{ label: 'Vorverkauf', amount: 16 }],
      partial: true,
    });
  });

  it('takes the first written date and time from a plain page, and leaves out a time from another day', () => {
    const plainPage = '<html><head><title>Kellerjazz</title></head><body><p>Do, 17.12.2026 · 19:30 Uhr</p><p>Eintritt 8 €</p></body></html>';
    expect(imp.parseEventPage(plainPage, PAGE)).toMatchObject({ date: '2026-12-17', start: '19:30', end: null, prices: [{ label: 'Eintritt', amount: 8 }] });
    const otherDay = yesticket('Show am 05.01.2027 im Substanz in München', '12.12.2026, 20:00 Uhr', []);
    expect(imp.parseEventPage(otherDay, PAGE)).toMatchObject({ title: 'Show', date: '2027-01-05', start: null, venue: 'Substanz' });
  });

  it('ignores impossible dates and long sentences with prices', () => {
    const html = '<html><head><title>Info</title></head><body><p>31.02.2027, 20:00 Uhr</p><p>Getränke gibt es an der Bar ab 3,50 € für alle Gäste des Abends</p></body></html>';
    expect(imp.parseEventPage(html, PAGE)).toMatchObject({ date: null, start: null, prices: [] });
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

  it('returns the page picture as base64 for the team only, and refuses other files and big ones', async () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
    const fetch = async () => new Response(jpeg, { status: 200, headers: { 'content-type': 'image/jpeg' } });
    const ok = await imp.importEvent({ token: 't', image: 'https://cdn.example.de/a.jpg' }, { supabaseFetch: team, fetch, lookup: publicDns });
    expect(ok).toEqual({ status: 200, body: { type: 'image/jpeg', data: jpeg.toString('base64') } });
    expect((await imp.importEvent({ token: 't', image: 'https://cdn.example.de/a.jpg' }, { supabaseFetch: notTeam, fetch, lookup: publicDns })).status).toBe(403);
    const svg = async () => new Response('<svg/>', { status: 200, headers: { 'content-type': 'image/svg+xml' } });
    expect((await imp.importEvent({ token: 't', image: 'https://cdn.example.de/a.svg' }, { supabaseFetch: team, fetch: svg, lookup: publicDns })).body.error).toMatch(/kein JPEG/);
    const big = async () => new Response(new Uint8Array(3 * 1024 * 1024 + 1), { status: 200, headers: { 'content-type': 'image/png' } });
    expect((await imp.importEvent({ token: 't', image: 'https://cdn.example.de/a.png' }, { supabaseFetch: team, fetch: big, lookup: publicDns })).body.error).toMatch(/3 MB/);
    const inside = await imp.importEvent({ token: 't', image: 'http://192.168.0.1/a.jpg' }, { supabaseFetch: team, fetch, lookup: publicDns });
    expect(inside.status).toBe(400);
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
    expect(importNotes({ ...draft, partial: true, date: null, start: null, venue: '' }, '2026-12-07')).toEqual([
      'Die Seite hat keine Event-Daten: nur Titel und Beschreibung übernommen. Datum, Zeit, Adresse und Preis bitte eintragen.',
    ]);
    expect(importNotes({ ...draft, partial: true, start: null }, '2026-12-07')).toEqual([
      'Die Seite hat keine Event-Daten: Datum, Ort und Preise aus dem Seitentext gelesen. Bitte besonders genau prüfen.',
      'Keine Uhrzeit gefunden.',
    ]);
  });
});

describe('calendar pages with several events', () => {
  const at = (name: string, startDate: string, extra = {}) => ({ ...EVENT, name, startDate, endDate: undefined, ...extra });

  it('offers every upcoming event in date order, without past ones or repeats, and fills in the next one', () => {
    const graph = {
      '@context': 'https://schema.org',
      '@graph': [
        at('Jazz Jam', '2026-12-17T20:00:00+01:00'),
        at('Rückblick', '2026-12-01T20:00:00+01:00'),
        at('Silvester Party', '2026-12-31T22:00:00+01:00'),
        at('Kino', '2026-12-15T19:00:00+01:00'),
        at('Jazz Jam', '2026-12-17T20:00:00+01:00'),
      ],
    };
    const draft = imp.parseEventPage(ldPage(graph), PAGE, '2026-12-13');
    expect(draft.choices.map((c: { title: string; date: string }) => `${c.date} ${c.title}`)).toEqual([
      '2026-12-15 Kino',
      '2026-12-17 Jazz Jam',
      '2026-12-31 Silvester Party',
    ]);
    // The page's own (first) event is still to come, so it stays in the form.
    expect(draft).toMatchObject({ title: 'Jazz Jam', date: '2026-12-17', start: '20:00', partial: false });
    expect(draft.choices[0]).toMatchObject({ venue: 'Club N!', prices: [{ label: 'Vorverkauf', amount: 12.5 }, { label: 'Abendkasse', amount: 15 }] });
  });

  it('starts with the next upcoming event when the first one is over', () => {
    const graph = { '@graph': [at('Rückblick', '2026-12-01T20:00:00+01:00'), at('B', '2026-12-20T20:00:00+01:00'), at('A', '2026-12-14T21:00:00+01:00')] };
    expect(imp.parseEventPage(ldPage(graph), PAGE, '2026-12-13')).toMatchObject({ title: 'A', date: '2026-12-14' });
  });

  it('keeps a single event page as it was, also when it lists one more event', () => {
    const graph = { '@graph': [at('Haupt', '2026-12-20T20:00:00+01:00'), at('Vorbei', '2026-12-01T20:00:00+01:00')] };
    const draft = imp.parseEventPage(ldPage(graph), PAGE, '2026-12-13');
    expect(draft.title).toBe('Haupt');
    expect(draft.choices).toBeUndefined();
    expect(imp.berlinToday(new Date('2026-12-13T23:30:00Z'))).toBe('2026-12-14');
  });

  it('labels each choice with weekday, day and a short title', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { choiceLabel } = require('../src/lib/eventImport');
    expect(choiceLabel({ title: 'Silvester Party', date: '2026-12-31' })).toBe('Do 31.12. · Silvester Party');
    expect(choiceLabel({ title: 'Ein sehr langer Titel für eine Veranstaltung', date: '2027-01-02' })).toBe('Sa 2.1. · Ein sehr langer Titel für eine…');
    expect(choiceLabel({ title: 'Ohne Datum', date: null })).toBe('Ohne Datum');
  });
});
