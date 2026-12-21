import { afterEach, describe, expect, it, jest } from '@jest/globals';

// Feed videos are read from the picked file; here the "file" is three bytes.
jest.mock('@/lib/readFile', () => ({ readFileBytes: async () => new Uint8Array([7, 8, 9]) }));
import type { SupabaseClient } from '@supabase/supabase-js';

import { lazyBackend, selectBackend } from '@/api';
import { createSupabaseBackend, toApiError } from '@/api/supabase';
import type { NewEventInput } from '@/api/types';
import { photoSource } from '@/api/photo';
import { eventFromCard, feedFromMedia, hhmm, mediaSource, profileFromRows, signUpMetadata, type EventCardRow } from '@/api/supabase-map';
import { termsVersion } from '@/content/legal';
import { eventImages, organizers } from '@/data/events';
import { defaultFilters } from '@/lib/filters';

const URL = 'https://abc.supabase.co';

const card = (patch: Partial<EventCardRow> = {}): EventCardRow => ({
  id: '860684ef-8681-b3b8-9e0f-07721fee2eab',
  title: 'The Party',
  tagline: 'Fun',
  description: 'Beste Party',
  category: 'party',
  starts_on: '2025-01-25',
  start_time: '22:00:00',
  end_time: '04:00:00',
  venue: 'Club N',
  district: 'Schwabing',
  city: 'München',
  address: 'Tanzstraße 9, 80802 München',
  latitude: 48.1597,
  longitude: 11.5858,
  prices: [{ label: 'Normal', amount: 7 }],
  min_price: '7.00',
  is_popular: true,
  is_event_of_the_day: false,
  likes_count: 3,
  created_by: null,
  organizer_id: '5d513b3f-0ed9-2888-d5a5-71aff5d33f2e',
  organizer_name: 'Club N!',
  organizer_logo_url: 'bundled:club-n',
  organizer_verified: true,
  organizer_phone: null,
  organizer_email: 'info@club-n.de',
  organizer_address: null,
  deal: { type: 'drink', title: 'Freigetränk', description: '', code: 'drink up', terms: '' },
  media: [
    { kind: 'image', url: 'bundled:party' },
    { kind: 'video', url: 'u1/clip.mp4' },
    { kind: 'image', url: 'u1/cover.jpg' },
  ],
  ...patch,
});

describe('mapping Supabase rows', () => {
  it('maps media: bundled photos, full URLs and storage paths', () => {
    expect(mediaSource('bundled:party', URL)).toBe(eventImages.party);
    expect(mediaSource('bundled:club-n', URL)).toBe(organizers.find((o) => o.logo)?.logo);
    expect(mediaSource('https://cdn.example.com/a.jpg', URL)).toEqual({ uri: 'https://cdn.example.com/a.jpg' });
    expect(mediaSource('u1/a.jpg', `${URL}/`, 'logos')).toEqual({ uri: `${URL}/storage/v1/object/public/logos/u1/a.jpg` });
    expect(mediaSource(null, URL)).toBeUndefined();
  });

  it('finds the feed item at its position, or else the first video', () => {
    const media: EventCardRow['media'] = [
      { kind: 'image', url: 'u1/cover.jpg', position: 0 },
      { kind: 'image', url: 'u1/feed.jpg', position: 100 },
    ];
    expect(feedFromMedia(media, URL)).toEqual({ kind: 'image', source: { uri: `${URL}/storage/v1/object/public/event-media/u1/feed.jpg` } });
    const event = eventFromCard(card({ media }), URL);
    expect(event.images).toEqual([{ uri: `${URL}/storage/v1/object/public/event-media/u1/cover.jpg` }]);
    expect(event.feed?.kind).toBe('image');
    expect(feedFromMedia([{ kind: 'video', url: 'u1/feed.mp4', position: 100 }], URL)).toEqual({
      kind: 'video',
      uri: `${URL}/storage/v1/object/public/event-media/u1/feed.mp4`,
    });
    // Rows from before positions were in the view: a video is the feed item.
    expect(feedFromMedia([{ kind: 'image', url: 'a.jpg' }, { kind: 'video', url: 'b.mp4' }], URL)?.kind).toBe('video');
    expect(feedFromMedia([{ kind: 'image', url: 'bundled:party', position: 0 }], URL)).toBeUndefined();
    expect(eventFromCard(card({ media: [] }), URL)).not.toHaveProperty('feed');
  });

  it('maps an event card to the app event', () => {
    const event = eventFromCard(card(), URL);
    expect(event).toMatchObject({
      id: card().id,
      date: '2025-01-25',
      start: '22:00',
      end: '04:00',
      coordinate: { latitude: 48.1597, longitude: 11.5858 },
      likes: 3,
      popular: true,
      eventOfTheDay: false,
      deal: { code: 'drink up' },
      organizer: { name: 'Club N!', verified: true, email: 'info@club-n.de' },
    });
    expect(event.organizer.phone).toBeUndefined();
    // Videos are left out of the photo list for now.
    expect(event.images).toEqual([eventImages.party, { uri: `${URL}/storage/v1/object/public/event-media/u1/cover.jpg` }]);
  });

  it('falls back to the default photo and no deal', () => {
    const event = eventFromCard(card({ media: [], deal: null, end_time: null, organizer_logo_url: null }), URL);
    expect(event.images).toEqual([eventImages.workshop]);
    expect(event.deal).toBeUndefined();
    expect(event.end).toBe('');
    expect(event.organizer.logo).toBeUndefined();
    expect(hhmm('09:30:00')).toBe('09:30');
  });

  it('reads the event website, and leaves it out when empty', () => {
    expect(eventFromCard(card({ website: 'https://tickets.example.de/x' }), URL).website).toBe('https://tickets.example.de/x');
    expect(eventFromCard(card({ website: null }), URL)).not.toHaveProperty('website');
  });

  it('builds the profile, with the organizer for companies', () => {
    const row = { id: 'u1', account_type: 'company' as const, first_name: 'Club N!', last_name: '', username: null, bio: '', city: 'München' };
    const org = { id: 'o1', name: 'Club N!', phone: '0731', email: 'info@club-n.de', address: null, logo_url: null, verification_status: 'pending' as const };
    expect(profileFromRows(row, 'info@club-n.de', org, URL)).toMatchObject({
      type: 'company',
      username: '',
      orgName: 'Club N!',
      organizerId: 'o1',
      phone: '0731',
      photo: null,
    });
    expect(profileFromRows({ ...row, account_type: 'user' }, 'a@b.de', null, URL)).not.toHaveProperty('organizerId');
  });

  it("uses the person's picture or the company's logo as the profile photo", () => {
    const row = { id: 'u1', account_type: 'user' as const, first_name: 'Emma', last_name: '', username: null, bio: '', city: 'München', avatar_url: 'u1/avatar-1.jpg' };
    expect(profileFromRows(row, 'a@b.de', null, URL).photo).toBe(`${URL}/storage/v1/object/public/avatars/u1/avatar-1.jpg`);
    expect(profileFromRows({ ...row, avatar_url: null }, 'a@b.de', null, URL).photo).toBeNull();
    const org = { id: 'o1', name: 'Club N!', phone: null, email: null, address: null, logo_url: 'bundled:club-n', verification_status: 'verified' as const };
    expect(profileFromRows({ ...row, account_type: 'company' }, 'a@b.de', org, URL).photo).toBe('bundled:club-n');
    expect(profileFromRows({ ...row, account_type: 'company' }, 'a@b.de', { ...org, logo_url: 'u1/logo-1.jpg' }, URL).photo).toBe(
      `${URL}/storage/v1/object/public/logos/u1/logo-1.jpg`,
    );
    expect(photoSource('bundled:avatar-emma')).toBeTruthy();
    expect(photoSource('https://x.de/a.jpg')).toEqual({ uri: 'https://x.de/a.jpg' });
    expect(photoSource(null)).toBeUndefined();
  });

  it('sends only filled sign-up fields in the trigger format', () => {
    expect(signUpMetadata({ type: 'company', orgName: 'Pulse Loft', phone: ' ', birthday: undefined })).toEqual({
      account_type: 'company',
      org_name: 'Pulse Loft',
      terms_version: termsVersion,
    });
  });
});

describe('errors', () => {
  it('turns Supabase errors into German messages', () => {
    expect(toApiError({ message: 'Invalid login credentials', status: 400 })).toMatchObject({ code: 'invalid_credentials' });
    expect(toApiError({ message: 'Email not confirmed', code: 'email_not_confirmed', status: 400 })).toMatchObject({ code: 'email_not_confirmed' });
    expect(toApiError({ code: 'otp_expired', message: 'Token has expired or is invalid' })).toMatchObject({ code: 'invalid_code' });
    expect(toApiError({ code: 'user_already_exists', message: 'User already registered' })).toMatchObject({ code: 'email_taken' });
    expect(toApiError(new TypeError('Failed to fetch'))).toMatchObject({ code: 'network' });
    expect(toApiError({ code: '42501', message: 'not signed in' })).toMatchObject({ code: 'not_signed_in' });
    expect(toApiError({ code: 'unexpected_failure', message: 'Database error saving new user', status: 500 }).message).toMatch(/ab 16 Jahren/);
    expect(toApiError({ code: '23514', message: 'hyve up ist erst ab 16 Jahren.' })).toMatchObject({ code: 'not_allowed' });
    expect(toApiError({ message: 'boom' }).message).toBe('Etwas ist schiefgelaufen. Bitte versuche es noch einmal.');
  });
});

describe('choosing the backend', () => {
  it('uses the mock without settings and Supabase with both', () => {
    expect(selectBackend(undefined, undefined).kind).toBe('mock');
    expect(selectBackend(URL, '').kind).toBe('mock');
    expect(selectBackend(URL, 'anon-key').kind).toBe('supabase');
  });
});

type Result = { data: unknown; error: unknown };

/**
 * Records every query-builder call and answers with the given result (or the one for the table in
 * `options.tables`). Storage uploads and copies are recorded too and fail with `options.uploadError` /
 * `options.copyError`.
 */
function fakeClient(
  result: Result,
  session: unknown = null,
  files: Record<string, { name: string; id: string | null }[]> = {},
  options: { tables?: Record<string, Result>; uploadError?: unknown; copyError?: unknown } = {},
) {
  const calls: unknown[][] = [];
  const chainFor = (answer: Result): unknown => {
    const chain: unknown = new Proxy(
      {},
      {
        get(_t, prop) {
          if (prop === 'then') return (resolve: (v: unknown) => void) => resolve(answer);
          return (...args: unknown[]) => {
            calls.push([prop, ...args]);
            return chain;
          };
        },
      },
    );
    return chain;
  };
  const client = {
    from: (table: string) => {
      calls.push(['from', table]);
      return chainFor(options.tables?.[table] ?? result);
    },
    rpc: async (name: string, params: unknown) => {
      calls.push(['rpc', name, params]);
      return result;
    },
    functions: {
      invoke: async (name: string, opts: unknown) => {
        calls.push(['invoke', name, opts]);
        return { data: null, error: null };
      },
    },
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      signUp: async () => result,
      signOut: async (options: unknown) => {
        calls.push(['signOut', options]);
        return { error: null };
      },
    },
    // Folder listings by "bucket:prefix"; folders have no id.
    storage: {
      from: (bucket: string) => ({
        list: async (prefix: string) => ({ data: files[`${bucket}:${prefix}`] ?? [], error: null }),
        remove: async (paths: string[]) => {
          calls.push(['remove', bucket, paths]);
          return { data: [], error: null };
        },
        copy: async (from: string, to: string) => {
          calls.push(['copy', bucket, from, to]);
          return options.copyError ? { data: null, error: options.copyError } : { data: { path: to }, error: null };
        },
        upload: async (path: string, body: Uint8Array, opts: unknown) => {
          calls.push(['upload', bucket, path, Array.from(body), opts]);
          return options.uploadError ? { data: null, error: options.uploadError } : { data: { path }, error: null };
        },
      }),
    },
  };
  return { client: client as unknown as SupabaseClient, calls };
}

describe('Supabase backend queries', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('lists events from event_cards with the filters', async () => {
    jest.useFakeTimers({ now: new Date(2025, 0, 25, 20, 0) });
    const { client, calls } = fakeClient({ data: [card()], error: null });
    const api = createSupabaseBackend(URL, 'key', client);
    const list = await api.events.list({ filters: { ...defaultFilters, categories: ['party'], date: '2025-01-25', price: [5, 20] } });
    expect(list).toHaveLength(1);
    expect(calls).toEqual(
      expect.arrayContaining([
        ['from', 'event_cards'],
        ['gte', 'starts_on', '2025-01-24'],
        ['in', 'category', ['party']],
        ['eq', 'starts_on', '2025-01-25'],
        ['neq', 'prices', '[]'],
        ['gte', 'min_price', 5],
        ['lte', 'min_price', 20],
      ]),
    );
  });

  it('leaves events that are over out of the list, an overnight event until the next morning', async () => {
    jest.useFakeTimers({ now: new Date(2025, 0, 26, 3, 0) });
    const rows = [
      card({ id: 'a', starts_on: '2025-01-25', start_time: '22:00:00', end_time: '04:00:00' }),
      card({ id: 'b', starts_on: '2025-01-25', start_time: '18:00:00', end_time: '23:00:00' }),
      card({ id: 'c', starts_on: '2025-01-26', start_time: '20:00:00', end_time: null }),
    ];
    const { client, calls } = fakeClient({ data: rows, error: null });
    const api = createSupabaseBackend(URL, 'key', client);
    const list = await api.events.list({ filters: defaultFilters });
    expect(list.map((e) => e.id)).toEqual(['a', 'c']);
    expect(calls).toContainEqual(['gte', 'starts_on', '2025-01-25']);
    expect(calls.some((c) => c[0] === 'neq')).toBe(false);
  });

  it("keeps an organizer's past events in their own list", async () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 3, 12, 0) });
    const { client, calls } = fakeClient({ data: [card({ organizer_id: 'o1' })], error: null });
    const api = createSupabaseBackend(URL, 'key', client);
    const list = await api.events.list({ organizerId: 'o1' });
    expect(list).toHaveLength(1);
    expect(calls).toContainEqual(['eq', 'organizer_id', 'o1']);
    expect(calls.some((c) => c[0] === 'gte' && c[1] === 'starts_on')).toBe(false);
  });

  it('asks the map function for the visible area; the top price means "and more"', async () => {
    const { client, calls } = fakeClient({ data: [], error: null });
    const api = createSupabaseBackend(URL, 'key', client);
    await api.events.list({ filters: defaultFilters, bounds: { north: 48.2, south: 48.1, east: 11.7, west: 11.5 } });
    expect(calls).toEqual([
      ['rpc', 'events_in_view', { p_south: 48.1, p_west: 11.5, p_north: 48.2, p_east: 11.7, p_categories: null, p_on: null, p_price_min: 0, p_price_max: null }],
    ]);
  });

  it('does not query for ids that are not uuids', async () => {
    const { client, calls } = fakeClient({ data: null, error: null });
    const api = createSupabaseBackend(URL, 'key', client);
    expect(await api.events.get('the-party')).toBeNull();
    expect(calls).toEqual([]);
  });

  it('needs a session for likes and vouchers', async () => {
    const { client } = fakeClient({ data: [], error: null });
    const api = createSupabaseBackend(URL, 'key', client);
    expect(await api.likes.list()).toEqual([]);
    await expect(api.likes.set('x', true)).rejects.toMatchObject({ code: 'not_signed_in' });
    await expect(api.deals.claim('x')).rejects.toMatchObject({ code: 'not_signed_in' });
  });

  it('reports a taken e-mail on sign-up', async () => {
    const { client } = fakeClient({ data: { user: { id: 'x', identities: [] }, session: null }, error: null });
    const api = createSupabaseBackend(URL, 'key', client);
    await expect(api.auth.signUp({ email: 'a@b.de', password: 'secret12', type: 'user' })).rejects.toMatchObject({ code: 'email_taken' });
  });

  it('returns the claimed voucher code', async () => {
    const { client } = fakeClient({ data: [{ event_id: 'e1', code: 'drink up', claimed_at: '2026-10-11T00:00:00Z' }], error: null }, { user: { id: 'u1' } });
    const api = createSupabaseBackend(URL, 'key', client);
    expect(await api.deals.claim('e1')).toEqual({ eventId: 'e1', code: 'drink up', claimedAt: '2026-10-11T00:00:00Z' });
  });

  it('loads the own vouchers with their codes through my_vouchers()', async () => {
    const { client, calls } = fakeClient({ data: [{ event_id: 'e1', code: 'drink up', claimed_at: '2026-10-11T00:00:00Z' }], error: null }, { user: { id: 'u1' } });
    const api = createSupabaseBackend(URL, 'key', client);
    expect(await api.deals.claims()).toEqual([{ eventId: 'e1', code: 'drink up', claimedAt: '2026-10-11T00:00:00Z' }]);
    expect(calls).toContainEqual(['rpc', 'my_vouchers', undefined]);
  });
});

describe('creating an event with a photo on Supabase', () => {
  const input: NewEventInput = {
    title: 'Fotoabend',
    tagline: '',
    description: 'Mit Bild',
    category: 'kultur',
    date: '2026-11-14',
    start: '19:00',
    end: '23:00',
    venue: 'Café Kosmos',
    district: 'Maxvorstadt',
    city: 'München',
    address: 'Dachauer Str. 7, 80335 München',
    coordinate: { latitude: 48.1445, longitude: 11.5568 },
    prices: [{ label: 'Eintritt', amount: 0 }],
    coverUri: 'file:///tmp/cover.jpg',
    coverData: 'AQID', // bytes 1, 2, 3
  };
  const eventId = '11111111-2222-3333-4444-555555555555';
  const tables = {
    profiles: { data: { id: 'u1', account_type: 'user', first_name: 'Emma', last_name: 'S', username: 'emma', bio: '', city: 'München' }, error: null },
    organizers: { data: null, error: null },
    events: { data: { id: eventId }, error: null },
    event_media: { data: null, error: null },
    event_cards: { data: card({ id: eventId, title: 'Fotoabend' }), error: null },
  };

  it('uploads the photo into the own folder first and links it as the cover', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1', email: 'e@x.de' } }, {}, { tables });
    const event = await createSupabaseBackend(URL, 'key', client).events.create(input);
    expect(event.id).toBe(eventId);
    const upload = calls.find(([name]) => name === 'upload')!;
    expect(upload[1]).toBe('event-media');
    expect(upload[2]).toMatch(/^u1\/cover-[0-9a-z]+-[0-9a-z]{6}\.jpg$/);
    expect(upload[3]).toEqual([1, 2, 3]);
    expect(upload[4]).toMatchObject({ contentType: 'image/jpeg', upsert: false });
    expect(calls.indexOf(upload)).toBeLessThan(calls.findIndex((c) => c[0] === 'from' && c[1] === 'events'));
    expect(calls).toContainEqual(['insert', { event_id: eventId, url: upload[2], position: 0 }]);
  });

  it('creates no event when the upload fails', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1' } }, {}, { tables, uploadError: { message: 'Payload too large' } });
    await expect(createSupabaseBackend(URL, 'key', client).events.create(input)).rejects.toMatchObject({ code: 'network' });
    expect(calls).not.toContainEqual(['from', 'events']);
  });

  it('removes the uploaded photo again when the event is refused', async () => {
    const refused = { ...tables, events: { data: null, error: { code: '42501', message: 'denied' } } };
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1' } }, {}, { tables: refused });
    await expect(createSupabaseBackend(URL, 'key', client).events.create(input)).rejects.toBeTruthy();
    const path = calls.find(([name]) => name === 'upload')![2];
    expect(calls).toContainEqual(['remove', 'event-media', [path]]);
    expect(calls).not.toContainEqual(['from', 'event_media']);
  });

  it('uploads a feed video as picked and links it at the feed position', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1' } }, {}, { tables });
    await createSupabaseBackend(URL, 'key', client).events.create({ ...input, feed: { kind: 'video', uri: 'file:///clip.mov', mimeType: 'video/quicktime' } });
    const video = calls.find(([name, , path]) => name === 'upload' && String(path).includes('/feed-'))!;
    expect(video[2]).toMatch(/^u1\/feed-[0-9a-z]+-[0-9a-z]{6}\.mov$/);
    expect(video[3]).toEqual([7, 8, 9]);
    expect(video[4]).toMatchObject({ contentType: 'video/quicktime', upsert: false });
    expect(calls).toContainEqual(['insert', { event_id: eventId, url: video[2], kind: 'video', position: 100 }]);
  });

  it('removes cover and feed files again when the event is refused', async () => {
    const refused = { ...tables, events: { data: null, error: { code: '42501', message: 'denied' } } };
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1' } }, {}, { tables: refused });
    await expect(
      createSupabaseBackend(URL, 'key', client).events.create({ ...input, feed: { kind: 'image', uri: 'file:///f.jpg', data: 'BAUG' } }),
    ).rejects.toBeTruthy();
    const paths = calls.filter(([name]) => name === 'upload').map((c) => c[2]);
    expect(paths).toHaveLength(2);
    expect(calls).toContainEqual(['remove', 'event-media', paths]);
  });

  it('links a remote image without uploading', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1' } }, {}, { tables });
    await createSupabaseBackend(URL, 'key', client).events.create({ ...input, coverUri: 'https://example.com/a.jpg', coverData: null });
    expect(calls.some(([name]) => name === 'upload')).toBe(false);
    expect(calls).toContainEqual(['insert', { event_id: eventId, url: 'https://example.com/a.jpg', position: 0 }]);
  });
});

describe('copying an own event on Supabase', () => {
  const sourceId = '99999999-2222-3333-4444-555555555555';
  const newId = '11111111-2222-3333-4444-555555555555';
  const input: NewEventInput = {
    title: 'Jazz im Keller',
    tagline: '',
    description: 'Jeden Donnerstag',
    category: 'kultur',
    date: '2026-11-19',
    start: '20:00',
    end: '23:00',
    venue: 'Café Kosmos',
    district: 'Maxvorstadt',
    city: 'München',
    address: 'Dachauer Str. 7, 80335 München',
    coordinate: { latitude: 48.1445, longitude: 11.5568 },
    prices: [{ label: 'Eintritt', amount: 0 }],
    copyMediaFrom: sourceId,
  };
  const tables = (createdBy: string | null) => ({
    profiles: { data: { id: 'u1', account_type: 'user', first_name: 'Emma', last_name: 'S', username: 'emma', bio: '', city: 'München' }, error: null },
    organizers: { data: null, error: null },
    events: { data: { id: newId }, error: null },
    event_media: {
      data: [
        { id: 'm0', url: 'u1/cover-old.jpg', kind: 'image', position: 0 },
        { id: 'm9', url: 'u1/feed-old.mov', kind: 'video', position: 100 },
      ],
      error: null,
    },
    event_cards: { data: card({ id: sourceId, created_by: createdBy }), error: null },
  });
  const session = { user: { id: 'u1' } };

  it('copies cover and feed files into the own folder and links the copies', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, session, {}, { tables: tables('u1') });
    await createSupabaseBackend(URL, 'key', client).events.create(input);
    const copies = calls.filter(([name]) => name === 'copy');
    expect(copies).toHaveLength(2);
    const [cover, feed] = copies;
    expect(cover.slice(0, 3)).toEqual(['copy', 'event-media', 'u1/cover-old.jpg']);
    expect(cover[3]).toMatch(/^u1\/cover-[0-9a-z]+-[0-9a-z]{6}\.jpg$/);
    expect(feed[2]).toBe('u1/feed-old.mov');
    expect(feed[3]).toMatch(/^u1\/feed-[0-9a-z]+-[0-9a-z]{6}\.mov$/);
    expect(calls.indexOf(feed)).toBeLessThan(calls.findIndex((c) => c[0] === 'from' && c[1] === 'events'));
    expect(calls).toContainEqual(['insert', { event_id: newId, url: cover[3], position: 0 }]);
    expect(calls).toContainEqual(['insert', { event_id: newId, url: feed[3], kind: 'video', position: 100 }]);
    const row = calls.find((c) => c[0] === 'insert' && (c[1] as { title?: string }).title)?.[1];
    expect(row).not.toHaveProperty('copyMediaFrom');
    expect(row).toHaveProperty('website', null);
  });

  it('takes a new cover and no feed when they were changed, and reuses bundled photos', async () => {
    const bundled = tables('u1');
    bundled.event_media.data = [{ id: 'm0', url: 'bundled:party', kind: 'image', position: 0 }];
    const reused = fakeClient({ data: null, error: null }, session, {}, { tables: bundled });
    await createSupabaseBackend(URL, 'key', reused.client).events.create(input);
    expect(reused.calls.some(([name]) => name === 'copy')).toBe(false);
    expect(reused.calls).toContainEqual(['insert', { event_id: newId, url: 'bundled:party', position: 0 }]);

    const changed = fakeClient({ data: null, error: null }, session, {}, { tables: tables('u1') });
    await createSupabaseBackend(URL, 'key', changed.client).events.create({ ...input, coverUri: 'file:///c.jpg', coverData: 'AQID', feed: null });
    expect(changed.calls.some(([name]) => name === 'copy')).toBe(false);
    expect(changed.calls.filter(([name]) => name === 'upload')).toHaveLength(1);
  });

  it("refuses someone else's event and removes the copies when the event is refused", async () => {
    const other = fakeClient({ data: null, error: null }, session, {}, { tables: tables('u2') });
    await expect(createSupabaseBackend(URL, 'key', other.client).events.create(input)).rejects.toMatchObject({ code: 'not_allowed' });
    expect(other.calls.some(([name]) => name === 'copy' || name === 'upload')).toBe(false);

    const refused = { ...tables('u1'), events: { data: null, error: { code: '42501', message: 'denied' } } };
    const { client, calls } = fakeClient({ data: null, error: null }, session, {}, { tables: refused });
    await expect(createSupabaseBackend(URL, 'key', client).events.create(input)).rejects.toBeTruthy();
    const copied = calls.filter(([name]) => name === 'copy').map((c) => c[3]);
    expect(calls).toContainEqual(['remove', 'event-media', copied]);
  });

  it('fails with a German message when a file cannot be copied, leaving nothing behind', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, session, {}, { tables: tables('u1'), copyError: { message: 'Object not found' } });
    await expect(createSupabaseBackend(URL, 'key', client).events.create(input)).rejects.toMatchObject({
      code: 'network',
      message: expect.stringContaining('Bilder des Events'),
    });
    expect(calls).not.toContainEqual(['from', 'events']);
  });
});

describe('editing and deleting an event on Supabase', () => {
  const eventId = '11111111-2222-3333-4444-555555555555';
  const input: NewEventInput = {
    title: 'Fotoabend XL',
    tagline: '',
    description: 'Mit Bild',
    category: 'kultur',
    date: '2026-11-14',
    start: '19:00',
    end: '23:00',
    venue: 'Café Kosmos',
    district: 'Maxvorstadt',
    city: 'München',
    address: 'Dachauer Str. 7, 80335 München',
    coordinate: { latitude: 48.1445, longitude: 11.5568 },
    prices: [{ label: 'Eintritt', amount: 0 }],
  };
  const tables = (createdBy: string | null) => ({
    events: { data: null, error: null },
    deals: { data: null, error: null },
    event_media: {
      data: [
        { id: 'm0', url: 'u1/cover-old.jpg', position: 0 },
        { id: 'm1', url: 'bundled:party', position: 1 },
      ],
      error: null,
    },
    event_cards: { data: card({ id: eventId, created_by: createdBy, deal: null }), error: null },
  });
  const session = { user: { id: 'u1' } };

  it('updates the columns and keeps the cover', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, session, {}, { tables: tables('u1') });
    const event = await createSupabaseBackend(URL, 'key', client).events.update(eventId, input);
    expect(event.id).toBe(eventId);
    expect(calls).toContainEqual(['update', expect.objectContaining({ title: 'Fotoabend XL', starts_on: '2026-11-14', end_time: '23:00' })]);
    expect(calls.find((c) => c[0] === 'update')![1]).not.toHaveProperty('organizer_id');
    expect(calls.some(([name]) => name === 'upload')).toBe(false);
    expect(calls.some(([name]) => name === 'remove')).toBe(false);
  });

  it('changes the deal in place, or adds it, and replaces the cover, removing the old file', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, session, {}, { tables: tables('u1') });
    const deal = { type: 'drink' as const, title: 'Freigetränk', description: '', code: 'FOTO', terms: '' };
    await createSupabaseBackend(URL, 'key', client).events.update(eventId, { ...input, deal, coverUri: 'file:///c.jpg', coverData: 'AQID' });
    // The event had no deal yet (see card()), so it is added.
    expect(calls).toContainEqual(['insert', { event_id: eventId, ...deal }]);
    const path = calls.find(([name]) => name === 'upload')![2];
    expect(calls).toContainEqual(['in', 'id', ['m0']]);
    expect(calls).toContainEqual(['insert', { event_id: eventId, url: path, position: 0 }]);
    expect(calls).toContainEqual(['remove', 'event-media', ['u1/cover-old.jpg']]);
  });

  it('replaces the feed item, or removes it with null, and keeps it when missing', async () => {
    const withFeed = tables('u1');
    withFeed.event_media.data.push({ id: 'm9', url: 'u1/feed-old.mp4', position: 100 });
    const replace = fakeClient({ data: null, error: null }, session, {}, { tables: withFeed });
    await createSupabaseBackend(URL, 'key', replace.client).events.update(eventId, { ...input, feed: { kind: 'image', uri: 'file:///f.jpg', data: 'AQID' } });
    const path = replace.calls.find(([name]) => name === 'upload')![2];
    expect(path).toMatch(/^u1\/feed-.*\.jpg$/);
    expect(replace.calls).toContainEqual(['in', 'id', ['m9']]);
    expect(replace.calls).toContainEqual(['insert', { event_id: eventId, url: path, kind: 'image', position: 100 }]);
    expect(replace.calls).toContainEqual(['remove', 'event-media', ['u1/feed-old.mp4']]);

    const clear = fakeClient({ data: null, error: null }, session, {}, { tables: withFeed });
    await createSupabaseBackend(URL, 'key', clear.client).events.update(eventId, { ...input, feed: null });
    expect(clear.calls.some(([name]) => name === 'upload')).toBe(false);
    expect(clear.calls).toContainEqual(['in', 'id', ['m9']]);
    expect(clear.calls).toContainEqual(['remove', 'event-media', ['u1/feed-old.mp4']]);
    expect(clear.calls.some(([name, row]) => name === 'insert' && (row as { position?: number }).position === 100)).toBe(false);

    const keep = fakeClient({ data: null, error: null }, session, {}, { tables: withFeed });
    await createSupabaseBackend(URL, 'key', keep.client).events.update(eventId, input);
    expect(keep.calls.some(([name]) => name === 'remove' || name === 'delete')).toBe(false);
  });

  it('deletes the event, then its uploaded files (not bundled photos)', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, session, {}, { tables: tables('u1') });
    await createSupabaseBackend(URL, 'key', client).events.remove(eventId);
    const deleteAt = calls.findIndex((c) => c[0] === 'delete');
    expect(deleteAt).toBeGreaterThan(-1);
    const removeAt = calls.findIndex((c) => c[0] === 'remove');
    expect(calls[removeAt]).toEqual(['remove', 'event-media', ['u1/cover-old.jpg']]);
    expect(removeAt).toBeGreaterThan(deleteAt);
  });

  it('changes an existing deal in place and removes a cleared one', async () => {
    const withDeal = { ...tables('u1'), event_cards: { data: card({ id: eventId, created_by: 'u1', deal: { type: 'drink', title: 'Alt', description: '', code: 'ALT', terms: '' } }), error: null } };
    const deal = { type: 'discount' as const, title: 'Neu', description: '', code: 'NEU', terms: '' };
    const first = fakeClient({ data: null, error: null }, session, {}, { tables: withDeal });
    await createSupabaseBackend(URL, 'key', first.client).events.update(eventId, { ...input, deal });
    expect(first.calls).toContainEqual(['update', deal]);
    expect(first.calls).not.toContainEqual(['insert', { event_id: eventId, ...deal }]);

    const second = fakeClient({ data: null, error: null }, session, {}, { tables: withDeal });
    await createSupabaseBackend(URL, 'key', second.client).events.update(eventId, input);
    const from = second.calls.findIndex((c) => c[0] === 'from' && c[1] === 'deals');
    expect(second.calls[from + 1]).toEqual(['delete']);
  });

  it("refuses someone else's event before changing anything", async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, session, {}, { tables: tables('someone-else') });
    const api = createSupabaseBackend(URL, 'key', client);
    await expect(api.events.update(eventId, input)).rejects.toMatchObject({ code: 'not_allowed' });
    await expect(api.events.remove(eventId)).rejects.toMatchObject({ code: 'not_allowed' });
    expect(calls.some(([name]) => name === 'update' || name === 'delete')).toBe(false);
  });

  it("lets the team change another team member's event for a team organizer", async () => {
    const teamTables = (managed: boolean) => ({
      ...tables('someone-else'),
      event_cards: { data: card({ id: eventId, created_by: 'someone-else', deal: null, organizer_team_managed: managed }), error: null },
    });
    // is_admin() answers true.
    const team = fakeClient({ data: true, error: null }, session, {}, { tables: teamTables(true) });
    const event = await createSupabaseBackend(URL, 'key', team.client).events.update(eventId, input);
    expect(event.organizer.teamManaged).toBe(true);
    expect(team.calls).toContainEqual(['rpc', 'is_admin', undefined]);
    expect(team.calls).toContainEqual(['update', expect.objectContaining({ title: 'Fotoabend XL' })]);
    // Not when the event isn't the team's, and not for someone outside the team.
    const privat = fakeClient({ data: true, error: null }, session, {}, { tables: teamTables(false) });
    await expect(createSupabaseBackend(URL, 'key', privat.client).events.remove(eventId)).rejects.toMatchObject({ code: 'not_allowed' });
    const outsider = fakeClient({ data: false, error: null }, session, {}, { tables: teamTables(true) });
    await expect(createSupabaseBackend(URL, 'key', outsider.client).events.remove(eventId)).rejects.toMatchObject({ code: 'not_allowed' });
    expect(outsider.calls.some(([name]) => name === 'delete')).toBe(false);
  });
});

describe('deleting the account on Supabase', () => {
  it('removes the uploaded files first, then the account, then forgets the session', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1' } }, {
      'event-media:u1': [
        { name: 'cover.jpg', id: 'f1' },
        { name: 'e1', id: null },
      ],
      'event-media:u1/e1': [{ name: 'clip.mp4', id: 'f2' }],
      'logos:u1': [{ name: 'logo.png', id: 'f3' }],
    });
    const api = createSupabaseBackend(URL, 'key', client);
    await api.auth.deleteAccount();
    expect(calls).toEqual([
      ['rpc', 'prepare_account_deletion', undefined],
      ['remove', 'event-media', ['u1/cover.jpg', 'u1/e1/clip.mp4']],
      ['remove', 'logos', ['u1/logo.png']],
      ['rpc', 'delete_my_account', undefined],
      ['signOut', { scope: 'local' }],
    ]);
  });

  it('needs a session and stops when the database refuses', async () => {
    await expect(createSupabaseBackend(URL, 'key', fakeClient({ data: null, error: null }).client).auth.deleteAccount()).rejects.toMatchObject({
      code: 'not_signed_in',
    });
    const { client, calls } = fakeClient({ data: null, error: { code: '42501', message: 'not signed in' } }, { user: { id: 'u1' } });
    await expect(createSupabaseBackend(URL, 'key', client).auth.deleteAccount()).rejects.toMatchObject({ code: 'not_signed_in' });
    expect(calls.some(([name]) => name === 'signOut')).toBe(false);
  });
});

describe('hidden events and blocks on Supabase', () => {
  const user = { user: { id: 'u1' } };

  it('lists them by type, empty when signed out', async () => {
    const rows = [
      { target_type: 'event', target_id: 'e1' },
      { target_type: 'organizer', target_id: 'user:u2' },
      { target_type: 'organizer', target_id: 'o1' },
    ];
    const signedOut = createSupabaseBackend(URL, 'key', fakeClient({ data: rows, error: null }).client);
    expect(await signedOut.hidden.list()).toEqual({ events: [], organizers: [] });
    const { client, calls } = fakeClient({ data: rows, error: null }, user);
    const api = createSupabaseBackend(URL, 'key', client);
    expect(await api.hidden.list()).toEqual({ events: ['e1'], organizers: ['user:u2', 'o1'] });
    expect(calls).toContainEqual(['from', 'hidden_content']);
  });

  it('saves and removes one, and accepts doing it twice', async () => {
    const { client, calls } = fakeClient({ data: null, error: { code: '23505', message: 'duplicate key' } }, user);
    const api = createSupabaseBackend(URL, 'key', client);
    await api.hidden.set('organizer', 'USER:AB', true);
    expect(calls).toContainEqual(['insert', { user_id: 'u1', target_type: 'organizer', target_id: 'user:ab' }]);

    const removed = fakeClient({ data: null, error: null }, user);
    await createSupabaseBackend(URL, 'key', removed.client).hidden.set('event', 'e1', false);
    expect(removed.calls).toEqual(
      expect.arrayContaining([['delete'], ['eq', 'user_id', 'u1'], ['eq', 'target_type', 'event'], ['eq', 'target_id', 'e1']]),
    );
  });

  it('needs a session to save', async () => {
    const api = createSupabaseBackend(URL, 'key', fakeClient({ data: null, error: null }).client);
    await expect(api.hidden.set('event', 'e1', true)).rejects.toMatchObject({ code: 'not_signed_in' });
  });
});

describe('lazy Supabase backend', () => {
  it('loads the implementation once, on first call', async () => {
    let loads = 0;
    const { client } = fakeClient({ data: null, error: null });
    const api = lazyBackend('supabase', async () => {
      loads += 1;
      return createSupabaseBackend(URL, 'key', client);
    });
    expect(loads).toBe(0);
    await expect(api.events.get('the-party')).resolves.toBeNull();
    await expect(api.likes.list()).resolves.toEqual([]);
    expect(loads).toBe(1);
  });

  it('passes every section through, reports included', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1' } });
    const api = lazyBackend('supabase', async () => createSupabaseBackend(URL, 'key', client));
    await api.reports.send({ target: 'event', id: 'e1', reason: 'scam' });
    expect(calls).toContainEqual(['rpc', 'report_content', expect.objectContaining({ p_target_id: 'e1' })]);
    expect(Object.keys(api).sort()).toEqual(['admin', 'auth', 'deals', 'errors', 'events', 'funnel', 'hidden', 'kind', 'likes', 'organizers', 'reports']);
  });

  it('sends error reports anonymously and never throws', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, { user: null });
    const api = lazyBackend('supabase', async () => createSupabaseBackend(URL, 'key', client));
    await api.errors.report({ message: 'boom', route: '/karte', platform: 'web', appVersion: '1.0.0', fatal: true });
    expect(calls).toContainEqual([
      'rpc',
      'report_client_error',
      { p_message: 'boom', p_stack: null, p_route: '/karte', p_platform: 'web', p_app_version: '1.0.0', p_fatal: true },
    ]);
    const broken = { ...client, rpc: () => Promise.reject(new Error('offline')) } as unknown as typeof client;
    const offline = createSupabaseBackend(URL, 'key', broken);
    await expect(offline.errors.report({ message: 'x', platform: 'ios', fatal: false })).resolves.toBeUndefined();
  });
});

describe('profile picture and logo on Supabase', () => {
  const user = { user: { id: 'u1', email: 'e@x.de' } };
  const person = { id: 'u1', account_type: 'user', first_name: 'Emma', last_name: 'S', username: 'emma', bio: '', city: 'München' };

  it("uploads a person's picture into avatars, links it and deletes the old file", async () => {
    const tables = { profiles: { data: { ...person, avatar_url: 'u1/avatar-old.jpg' }, error: null }, organizers: { data: null, error: null } };
    const { client, calls } = fakeClient({ data: null, error: null }, user, {}, { tables });
    await createSupabaseBackend(URL, 'key', client).auth.setPhoto({ uri: 'file:///a.jpg', data: 'AQID' });
    const upload = calls.find(([name]) => name === 'upload')!;
    expect(upload[1]).toBe('avatars');
    expect(upload[2]).toMatch(/^u1\/avatar-[0-9a-z]+-[0-9a-z]{6}\.jpg$/);
    expect(upload[3]).toEqual([1, 2, 3]);
    expect(upload[4]).toMatchObject({ contentType: 'image/jpeg', upsert: false });
    expect(calls).toContainEqual(['update', { avatar_url: upload[2] }]);
    expect(calls).toContainEqual(['remove', 'avatars', ['u1/avatar-old.jpg']]);
  });

  it("sets a company's logo on its organizer and keeps a bundled one's file alone", async () => {
    const tables = {
      profiles: { data: { ...person, account_type: 'company', avatar_url: null }, error: null },
      organizers: { data: { id: 'o1', name: 'Club N!', phone: null, email: null, address: null, logo_url: 'bundled:club-n', verification_status: 'verified' }, error: null },
    };
    const { client, calls } = fakeClient({ data: null, error: null }, user, {}, { tables });
    await createSupabaseBackend(URL, 'key', client).auth.setPhoto({ uri: 'file:///a.jpg', data: 'AQID' });
    const upload = calls.find(([name]) => name === 'upload')!;
    expect(upload[1]).toBe('logos');
    expect(upload[2]).toMatch(/^u1\/logo-/);
    expect(calls).toContainEqual(['update', { logo_url: upload[2] }]);
    expect(calls).toContainEqual(['eq', 'id', 'o1']);
    expect(calls.some(([name]) => name === 'remove')).toBe(false);
  });

  it('removes the picture and its file', async () => {
    const tables = { profiles: { data: { ...person, avatar_url: 'u1/avatar-old.jpg' }, error: null }, organizers: { data: null, error: null } };
    const { client, calls } = fakeClient({ data: null, error: null }, user, {}, { tables });
    await createSupabaseBackend(URL, 'key', client).auth.setPhoto(null);
    expect(calls.some(([name]) => name === 'upload')).toBe(false);
    expect(calls).toContainEqual(['update', { avatar_url: null }]);
    expect(calls).toContainEqual(['remove', 'avatars', ['u1/avatar-old.jpg']]);
  });

  it('changes nothing when the upload fails, and needs a session', async () => {
    const tables = { profiles: { data: { ...person, avatar_url: null }, error: null }, organizers: { data: null, error: null } };
    const { client, calls } = fakeClient({ data: null, error: null }, user, {}, { tables, uploadError: { message: 'Payload too large' } });
    await expect(createSupabaseBackend(URL, 'key', client).auth.setPhoto({ uri: 'x', data: 'AQID' })).rejects.toMatchObject({
      code: 'network',
      message: expect.stringContaining('Profilbild'),
    });
    expect(calls.some(([name]) => name === 'update')).toBe(false);
    const signedOut = fakeClient({ data: null, error: null });
    await expect(createSupabaseBackend(URL, 'key', signedOut.client).auth.setPhoto(null)).rejects.toMatchObject({ code: 'not_signed_in' });
  });
});

describe('company sign-up on Supabase', () => {
  const verifying = (type: 'user' | 'company') => {
    const row = { id: 'u1', account_type: type, first_name: 'Kim', last_name: '', username: null, bio: '', city: 'München' };
    const organizer = { id: 'o1', owner_id: 'u1', name: 'Bar Test', phone: null, email: null, address: null, logo_url: null, verification_status: 'pending' };
    const fake = fakeClient({ data: null, error: null }, null, {}, { tables: { profiles: { data: row, error: null }, organizers: { data: organizer, error: null } } });
    (fake.client.auth as unknown as { verifyOtp: () => Promise<unknown> }).verifyOtp = async () => ({
      data: { user: { id: 'u1', email: 'kim@bar-test.de' } },
      error: null,
    });
    return fake;
  };

  it('asks report-notify to tell the owner about a new company, not about people', async () => {
    const company = verifying('company');
    await createSupabaseBackend(URL, 'key', company.client).auth.verifySignUp('kim@bar-test.de', '123456');
    expect(company.calls.filter((c) => c[0] === 'invoke')).toEqual([['invoke', 'report-notify', { body: {} }]]);
    const person = verifying('user');
    await createSupabaseBackend(URL, 'key', person.client).auth.verifySignUp('kim@bar-test.de', '123456');
    expect(person.calls.filter((c) => c[0] === 'invoke')).toEqual([]);
  });
});

describe('reports on Supabase', () => {
  it('sends a report through report_content()', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1' } });
    const api = createSupabaseBackend(URL, 'key', client);
    await api.reports.send({ target: 'event', id: 'e1', reason: 'scam', details: '  Fake-Tickets  ' });
    await api.reports.send({ target: 'organizer', id: 'o1', reason: 'other', details: '   ' });
    expect(calls).toContainEqual(['rpc', 'report_content', { p_target_type: 'event', p_target_id: 'e1', p_reason: 'scam', p_details: 'Fake-Tickets' }]);
    expect(calls).toContainEqual(['rpc', 'report_content', { p_target_type: 'organizer', p_target_id: 'o1', p_reason: 'other', p_details: null }]);
    // Each saved report asks the Edge Function to e-mail the owner.
    expect(calls.filter((c) => c[0] === 'invoke')).toEqual([
      ['invoke', 'report-notify', { body: {} }],
      ['invoke', 'report-notify', { body: {} }],
    ]);
  });

  it('saves the report even when the e-mail function is unreachable', async () => {
    const { client, calls } = fakeClient({ data: null, error: null }, { user: { id: 'u1' } });
    (client as unknown as { functions: { invoke: () => Promise<never> } }).functions.invoke = () => Promise.reject(new Error('offline'));
    const api = createSupabaseBackend(URL, 'key', client);
    await expect(api.reports.send({ target: 'event', id: 'e1', reason: 'scam' })).resolves.toBeUndefined();
    expect(calls).toContainEqual(['rpc', 'report_content', expect.objectContaining({ p_target_id: 'e1' })]);
  });

  it('does not call the e-mail function when the report fails', async () => {
    const { client, calls } = fakeClient({ data: null, error: { code: '54000', message: 'x' } }, { user: { id: 'u1' } });
    await expect(createSupabaseBackend(URL, 'key', client).reports.send({ target: 'event', id: 'e1', reason: 'scam' })).rejects.toBeTruthy();
    expect(calls.some((c) => c[0] === 'invoke')).toBe(false);
  });

  it('explains a missing target and the daily limit in German', async () => {
    const send = (code: string) =>
      createSupabaseBackend(URL, 'key', fakeClient({ data: null, error: { code, message: 'x' } }, { user: { id: 'u1' } }).client).reports.send({
        target: 'event',
        id: 'e1',
        reason: 'scam',
      });
    await expect(send('P0002')).rejects.toMatchObject({ message: 'Diesen Inhalt gibt es nicht mehr.' });
    await expect(send('54000')).rejects.toMatchObject({ message: expect.stringContaining('viele Meldungen') });
  });

  it('needs a signed-in person', async () => {
    const api = createSupabaseBackend(URL, 'key', fakeClient({ data: null, error: null }).client);
    await expect(api.reports.send({ target: 'event', id: 'e1', reason: 'scam' })).rejects.toMatchObject({ code: 'not_signed_in' });
  });

  it('loads the numbers of own events through my_event_stats()', async () => {
    const rows = [
      { event_id: 'e1', saves: 12, vouchers: 3, saves_week: 4, vouchers_week: 1, views: 80, views_week: 20 },
      // A database from before the week columns.
      { event_id: 'e2', saves: 5, vouchers: 0 },
    ];
    const { client, calls } = fakeClient({ data: rows, error: null }, { user: { id: 'u1' } });
    const api = createSupabaseBackend(URL, 'key', client);
    expect(await api.events.stats()).toEqual([
      { eventId: 'e1', saves: 12, vouchers: 3, savesWeek: 4, vouchersWeek: 1, views: 80, viewsWeek: 20 },
      { eventId: 'e2', saves: 5, vouchers: 0, savesWeek: 0, vouchersWeek: 0, views: 0, viewsWeek: 0 },
    ]);
    expect(calls).toContainEqual(['rpc', 'my_event_stats', undefined]);
  });

  it('has no numbers when signed out', async () => {
    const { client, calls } = fakeClient({ data: [{ event_id: 'e1', saves: 12, vouchers: 3 }], error: null });
    const api = createSupabaseBackend(URL, 'key', client);
    expect(await api.events.stats()).toEqual([]);
    expect(calls.some((c) => c[1] === 'my_event_stats')).toBe(false);
  });

  it('counts a view through record_event_view() and never throws', async () => {
    const { client, calls } = fakeClient({ data: null, error: null });
    await createSupabaseBackend(URL, 'key', client).events.viewed('e1');
    expect(calls).toContainEqual(['rpc', 'record_event_view', { p_event: 'e1' }]);
    const failing = fakeClient({ data: null, error: { message: 'Could not find the function', code: 'PGRST202' } });
    await expect(createSupabaseBackend(URL, 'key', failing.client).events.viewed('e1')).resolves.toBeUndefined();
  });
});
