import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { createMockBackend } from '@/api/mock';
import { ApiError, type NewEventInput } from '@/api/types';
import { eventImages, events, organizers } from '@/data/events';
import { defaultFilters } from '@/lib/filters';
import { isoDay } from '@/lib/schedule';
import { addDays, rebaseSamples, upcoming } from '@/lib/upcoming';

let api = createMockBackend();

/** The sample events that are not over yet: the earliest (today 18:00–23:00) leaves the lists at 23:00. */
const listedSamples = () => upcoming(rebaseSamples(events)).length;

beforeEach(async () => {
  await AsyncStorage.clear();
  api = createMockBackend();
});

const newEvent = (patch: Partial<NewEventInput> = {}): NewEventInput => {
  const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, popular: _p, eventOfTheDay: _e, ...fields } = events[0];
  // Next week: events that are over leave the lists.
  return { ...fields, title: 'Jazz im Keller', date: addDays(isoDay(new Date()), 7), ...patch };
};

async function expectApiError(promise: Promise<unknown>, code: ApiError['code']) {
  await expect(promise).rejects.toBeInstanceOf(ApiError);
  await expect(promise).rejects.toMatchObject({ code });
}

describe('sign-in', () => {
  it('opens the demo user for any e-mail and remembers the session', async () => {
    const profile = await api.auth.signIn('mia@example.com', 'secret1');
    expect(profile).toMatchObject({ type: 'user', firstName: 'Emma', email: 'mia@example.com' });
    // A new app start (new backend instance) restores the session from storage.
    expect(await createMockBackend().auth.currentProfile()).toMatchObject({ email: 'mia@example.com' });
  });

  it('opens the Club N! company account for its e-mail', async () => {
    const profile = await api.auth.signIn('  INFO@club-n.de ', 'secret1');
    expect(profile).toMatchObject({ type: 'company', orgName: 'Club N!', organizerId: 'n-club' });
  });

  it('rejects an empty password', async () => {
    await expectApiError(api.auth.signIn('mia@example.com', ''), 'invalid_credentials');
  });

  it('signs out', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    await api.auth.signOut();
    expect(await api.auth.currentProfile()).toBeNull();
  });
});

describe('sign-up', () => {
  it('creates a user after the 6-digit code', async () => {
    await api.auth.signUp({ email: 'Mia@Example.com', password: 'supersecret', type: 'user', firstName: 'Mia', city: 'Berlin' });
    await expectApiError(api.auth.verifySignUp('mia@example.com', '12'), 'invalid_code');
    const profile = await api.auth.verifySignUp('mia@example.com', '123456');
    expect(profile).toMatchObject({ type: 'user', firstName: 'Mia', city: 'Berlin', email: 'mia@example.com' });
    expect(await api.auth.currentProfile()).toEqual(profile);
    // Logging in again finds the account instead of the demo user.
    await api.auth.signOut();
    expect(await api.auth.signIn('mia@example.com', 'supersecret')).toMatchObject({ firstName: 'Mia' });
  });

  it('refuses a code for an e-mail that never signed up', async () => {
    await expectApiError(api.auth.verifySignUp('nobody@example.com', '123456'), 'invalid_code');
  });

  it('refuses an e-mail that is already registered', async () => {
    await api.auth.signUp({ email: 'mia@example.com', password: 'supersecret', type: 'user' });
    await api.auth.verifySignUp('mia@example.com', '123456');
    await expectApiError(api.auth.signUp({ email: 'MIA@example.com', password: 'x', type: 'user' }), 'email_taken');
    await expectApiError(api.auth.signUp({ email: 'info@club-n.de', password: 'x', type: 'company' }), 'email_taken');
  });

  it('refuses people under 16 like the database', async () => {
    const year = new Date().getFullYear();
    await expectApiError(api.auth.signUp({ email: 'lea@example.com', password: 'supersecret', type: 'user', birthday: `01.01.${year - 10}` }), 'not_allowed');
    await api.auth.signUp({ email: 'ben@example.com', password: 'supersecret', type: 'user', birthday: `01.01.${year - 20}` });
  });

  it('creates an unverified organizer for a company', async () => {
    await api.auth.signUp({
      email: 'hallo@kulturkeller.de',
      password: 'supersecret',
      type: 'company',
      orgName: 'Kulturkeller',
      phone: '089 1',
      address: 'Weg 1, 81539 München',
    });
    const profile = await api.auth.verifySignUp('hallo@kulturkeller.de', '654321');
    expect(profile).toMatchObject({ type: 'company', firstName: 'Kulturkeller', orgName: 'Kulturkeller', lastName: '' });
    const organizer = await api.organizers.get(profile.organizerId!);
    expect(organizer).toMatchObject({ name: 'Kulturkeller', verified: false, phone: '089 1', email: 'hallo@kulturkeller.de' });
  });
});

describe('password reset', () => {
  it('needs the code for the same e-mail', async () => {
    await api.auth.requestPasswordReset('Mia@example.com');
    await expectApiError(api.auth.verifyPasswordReset('other@example.com', '123456'), 'invalid_code');
    await expectApiError(api.auth.verifyPasswordReset('mia@example.com', '1234'), 'invalid_code');
    await expect(api.auth.verifyPasswordReset('mia@example.com', '123456')).resolves.toBeUndefined();
    await expect(api.auth.setNewPassword('supersecret')).resolves.toBeUndefined();
  });
});

describe('profile', () => {
  it('needs a session', async () => {
    await expectApiError(api.auth.updateProfile({ city: 'Hamburg' }), 'not_signed_in');
  });

  it('updates the company organizer with the contact details', async () => {
    await api.auth.signUp({ email: 'hallo@kulturkeller.de', password: 'supersecret', type: 'company', orgName: 'Kulturkeller' });
    const profile = await api.auth.verifySignUp('hallo@kulturkeller.de', '123456');
    await api.auth.updateProfile({ orgName: 'Kulturkeller Giesing', phone: '089 2' });
    expect(await api.organizers.get(profile.organizerId!)).toMatchObject({ name: 'Kulturkeller Giesing', phone: '089 2' });
  });
});

describe('profile picture and logo', () => {
  it('gives the demo accounts their pictures, also when saved before pictures existed', async () => {
    expect((await api.auth.signIn('mia@example.com', 'secret1')).photo).toBe('bundled:avatar-emma');
    expect((await api.auth.signIn('info@club-n.de', 'secret1')).photo).toBe('bundled:club-n');
    const { photo: _photo, ...old } = (await api.auth.signIn('mia@example.com', 'secret1'))!;
    await AsyncStorage.setItem('hyveup-mock-backend', JSON.stringify({ session: old }));
    expect((await createMockBackend().auth.currentProfile())?.photo).toBe('bundled:avatar-emma');
  });

  it("sets and removes a person's picture, and keeps it across app starts", async () => {
    await expectApiError(api.auth.setPhoto({ uri: 'x', data: 'AQID' }), 'not_signed_in');
    await api.auth.signUp({ email: 'lea@example.com', password: 'supersecret', type: 'user', firstName: 'Lea' });
    expect((await api.auth.verifySignUp('lea@example.com', '123456')).photo).toBeUndefined();
    expect((await api.auth.setPhoto({ uri: 'blob:x', data: 'AQID' })).photo).toBe('data:image/jpeg;base64,AQID');
    expect((await createMockBackend().auth.currentProfile())?.photo).toBe('data:image/jpeg;base64,AQID');
    expect((await api.auth.setPhoto(null)).photo).toBeNull();
    // Removing the demo picture sticks too.
    await api.auth.signIn('mia@example.com', 'secret1');
    await api.auth.setPhoto(null);
    expect((await createMockBackend().auth.currentProfile())?.photo).toBeNull();
  });

  it("shows a company's logo on its organizer page and its events", async () => {
    await api.auth.signIn('info@club-n.de', 'secret1');
    await api.auth.setPhoto({ uri: 'blob:x', data: 'AQID' });
    const logo = { uri: 'data:image/jpeg;base64,AQID' };
    expect((await api.organizers.get('n-club'))?.logo).toEqual(logo);
    expect((await api.events.get('the-party'))?.organizer.logo).toEqual(logo);
    await api.auth.setPhoto(null);
    expect((await api.organizers.get('n-club'))?.logo).toBeUndefined();
    expect((await api.events.list({ organizerId: 'n-club' }))[0].organizer.logo).toBeUndefined();
  });
});

describe('events', () => {
  it('lists the sample events and finds them by id', async () => {
    expect(await api.events.list()).toHaveLength(listedSamples());
    expect(await api.events.get('the-party')).toMatchObject({ title: 'The Party' });
    expect(await api.events.get('missing')).toBeNull();
  });

  it('filters by organizer, filters and map area', async () => {
    const byClub = await api.events.list({ organizerId: 'n-club' });
    expect(byClub.length).toBeGreaterThan(0);
    expect(byClub.every((e) => e.organizer.id === 'n-club')).toBe(true);
    const parties = await api.events.list({ filters: { ...defaultFilters, categories: ['party'] } });
    expect(parties.every((e) => e.category === 'party')).toBe(true);
    const party = events[0].coordinate;
    const around = await api.events.list({
      bounds: { north: party.latitude + 0.001, south: party.latitude - 0.001, east: party.longitude + 0.001, west: party.longitude - 0.001 },
    });
    expect(around.map((e) => e.id)).toContain('the-party');
    expect(around.length).toBeLessThan(events.length);
  });

  it('needs a session to create events', async () => {
    await expectApiError(api.events.create(newEvent()), 'not_signed_in');
  });

  it('publishes company events under the company organizer, newest first', async () => {
    await api.auth.signIn('info@club-n.de', 'secret1');
    const created = await api.events.create(newEvent({ coverUri: 'https://example.com/cover.jpg' }));
    expect(created.organizer).toMatchObject({ id: 'n-club', name: 'Club N!' });
    expect(created.images).toEqual([{ uri: 'https://example.com/cover.jpg' }]);
    expect((await api.events.list())[0].id).toBe(created.id);
    expect((await api.events.list({ organizerId: 'n-club' })).map((e) => e.id)).toContain(created.id);
  });

  it('publishes user events under the person, with the default photo', async () => {
    const profile = await api.auth.signIn('mia@example.com', 'secret1');
    const created = await api.events.create(newEvent());
    expect(created.organizer.id).toBe(`user:${profile.id}`);
    expect(created.images).toEqual([eventImages.workshop]);
    expect(await api.organizers.get(created.organizer.id)).toMatchObject({ name: 'Emma' });
  });

  it('restores saved events with safe images and current organizer logos', async () => {
    const stored = {
      ...events[0],
      id: 'mine-3',
      organizer: { id: 'n-club', name: 'Club N!', logo: 12345 },
      images: [{ uri: 'blob:http://localhost/abc' }, { uri: 'https://example.com/a.jpg' }, 42],
    };
    await AsyncStorage.setItem('hyveup-mock-backend', JSON.stringify({ events: [stored] }));
    const restored = (await createMockBackend().events.get('mine-3'))!;
    expect(restored.images[0]).toBe(eventImages.workshop);
    expect(restored.images[1]).toEqual({ uri: 'https://example.com/a.jpg' });
    expect(restored.images[2]).toBe(eventImages.workshop);
    expect(restored.organizer.logo).toBe(organizers[0].logo);
  });

  it('restores a saved feed item unless its file is gone', async () => {
    const video = { ...events[0], id: 'mine-4', feed: { kind: 'video', uri: 'file:///clip.mp4' } };
    const dead = { ...events[0], id: 'mine-5', feed: { kind: 'video', uri: 'blob:http://localhost/x' } };
    const bundled = { ...events[0], id: 'mine-6', feed: { kind: 'image', source: 42 } };
    await AsyncStorage.setItem('hyveup-mock-backend', JSON.stringify({ events: [video, dead, bundled] }));
    const backend = createMockBackend();
    expect((await backend.events.get('mine-4'))?.feed).toEqual({ kind: 'video', uri: 'file:///clip.mp4' });
    expect(await backend.events.get('mine-5')).not.toHaveProperty('feed');
    expect(await backend.events.get('mine-6')).not.toHaveProperty('feed');
  });
});

describe('editing and deleting own events', () => {
  const deal = { type: 'drink' as const, title: 'Freigetränk', description: '', code: 'JAZZ', terms: '' };

  it('changes an own event and keeps its cover unless a new one is given', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    const created = await api.events.create(newEvent({ coverUri: 'file:///cover.jpg', deal }));
    expect(created.createdBy).toBe('demo-emma');

    const changed = await api.events.update(created.id, newEvent({ title: 'Jazz im Hof', deal }));
    expect(changed).toMatchObject({ id: created.id, title: 'Jazz im Hof', createdBy: 'demo-emma', images: [{ uri: 'file:///cover.jpg' }] });
    expect((await api.events.get(created.id))?.title).toBe('Jazz im Hof');

    const recovered = await api.events.update(created.id, newEvent({ coverUri: 'file:///new.jpg', deal }));
    expect(recovered.images).toEqual([{ uri: 'file:///new.jpg' }]);
  });

  it('adds, keeps, replaces and removes the feed picture or video', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    const created = await api.events.create(newEvent({ feed: { kind: 'image', uri: 'file:///feed.jpg', data: 'AQID' } }));
    expect(created.feed).toEqual({ kind: 'image', source: { uri: 'file:///feed.jpg' } });
    expect((await api.events.update(created.id, newEvent())).feed).toEqual(created.feed);
    const video = await api.events.update(created.id, newEvent({ feed: { kind: 'video', uri: 'file:///clip.mp4', mimeType: 'video/mp4' } }));
    expect(video.feed).toEqual({ kind: 'video', uri: 'file:///clip.mp4' });
    expect(await api.events.update(created.id, newEvent({ feed: null }))).not.toHaveProperty('feed');
    expect(await api.events.get(created.id)).not.toHaveProperty('feed');
  });

  it('copies an own event as a new one with its cover and feed, unless they are replaced', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    const original = await api.events.create(newEvent({ coverUri: 'file:///cover.jpg', feed: { kind: 'image', uri: 'file:///feed.jpg', data: 'AQID' }, deal }));
    const copy = await api.events.create(newEvent({ date: addDays(original.date, 7), deal, copyMediaFrom: original.id }));
    expect(copy.id).not.toBe(original.id);
    expect(copy).toMatchObject({ date: addDays(original.date, 7), images: [{ uri: 'file:///cover.jpg' }], feed: original.feed, deal, createdBy: 'demo-emma' });
    expect(copy).not.toHaveProperty('copyMediaFrom');
    const fresh = await api.events.create(newEvent({ coverUri: 'file:///other.jpg', feed: null, copyMediaFrom: original.id }));
    expect(fresh.images).toEqual([{ uri: 'file:///other.jpg' }]);
    expect(fresh).not.toHaveProperty('feed');
    // Deleting the original leaves the copy.
    await api.events.remove(original.id);
    expect((await api.events.get(copy.id))?.images).toEqual([{ uri: 'file:///cover.jpg' }]);
    // Only own events can be copied.
    await expectApiError(api.events.create(newEvent({ copyMediaFrom: events[0].id })), 'not_allowed');
  });

  it('removes the deal and its vouchers when the deal is cleared', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    const created = await api.events.create(newEvent({ deal }));
    await api.deals.claim(created.id);
    const changed = await api.events.update(created.id, newEvent({ deal: undefined }));
    expect(changed.deal).toBeUndefined();
    expect(await api.deals.claims()).toEqual([]);
  });

  it('deletes an own event with its likes and vouchers', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    const created = await api.events.create(newEvent({ deal }));
    await api.likes.set(created.id, true);
    await api.deals.claim(created.id);
    await api.events.remove(created.id);
    expect(await api.events.get(created.id)).toBeNull();
    expect(await api.likes.list()).toEqual([]);
    expect(await api.deals.claims()).toEqual([]);
  });

  it("refuses sample events, other people's events and visitors", async () => {
    await expectApiError(api.events.update(events[0].id, newEvent()), 'not_signed_in');
    await api.auth.signIn('info@club-n.de', 'secret1');
    const clubEvent = await api.events.create(newEvent());
    await expectApiError(api.events.update(events[0].id, newEvent()), 'not_allowed');
    await expectApiError(api.events.remove(events[0].id), 'not_allowed');
    await api.auth.signOut();
    await api.auth.signIn('mia@example.com', 'secret1');
    await expectApiError(api.events.update(clubEvent.id, newEvent()), 'not_allowed');
    await expectApiError(api.events.remove(clubEvent.id), 'not_allowed');
    await expectApiError(api.events.remove('gibt-es-nicht'), 'not_allowed');
  });
});

describe('numbers for organizers', () => {
  it("counts saves and vouchers of the company's events, including the sample ones", async () => {
    const party = events.find((e) => e.id === 'the-party')!;
    await api.auth.signIn('mia@example.com', 'secret1');
    await api.likes.set('the-party', true);
    await api.deals.claim('the-party');
    expect(await api.events.stats()).toEqual([]);

    await api.auth.signIn('info@club-n.de', 'secret1');
    const own = await api.events.create(newEvent());
    const stats = await api.events.stats();
    expect(stats).toContainEqual({ eventId: 'the-party', saves: party.likes + 1, vouchers: 1, savesWeek: 1, vouchersWeek: 1, views: 0, viewsWeek: 0 });
    expect(stats).toContainEqual({ eventId: own.id, saves: 0, vouchers: 0, savesWeek: 0, vouchersWeek: 0, views: 0, viewsWeek: 0 });
    const clubEvents = events.filter((e) => e.organizer.id === party.organizer.id).length;
    expect(stats).toHaveLength(clubEvents + 1);
  });

  it("counts a person's own events and nothing when signed out", async () => {
    expect(await api.events.stats()).toEqual([]);
    await api.auth.signIn('mia@example.com', 'secret1');
    const own = await api.events.create(newEvent());
    await api.likes.set(own.id, true);
    expect(await api.events.stats()).toEqual([{ eventId: own.id, saves: 1, vouchers: 0, savesWeek: 1, vouchersWeek: 0, views: 0, viewsWeek: 0 }]);
  });

  it('counts only the saves and claims of the last 7 days in the week numbers', async () => {
    const realNow = Date.now();
    await api.auth.signIn('info@club-n.de', 'secret1');
    const own = await api.events.create(newEvent({ deal: { ...events.find((e) => e.deal)!.deal!, code: 'JAZZ' } }));
    // Mia saved and claimed 8 days ago (saving again today keeps that time); the club saves today.
    const spy = jest.spyOn(Date, 'now').mockReturnValue(realNow - 8 * 24 * 3600 * 1000);
    const RealDate = Date;
    global.Date = class extends RealDate {
      constructor(...args: unknown[]) {
        super(...((args.length ? args : [RealDate.now()]) as []));
      }
    } as DateConstructor;
    try {
      await api.auth.signIn('mia@example.com', 'secret1');
      await api.likes.set(own.id, true);
      await api.deals.claim(own.id);
    } finally {
      global.Date = RealDate;
      spy.mockRestore();
    }
    await api.likes.set(own.id, true);
    await api.auth.signIn('info@club-n.de', 'secret1');
    await api.likes.set(own.id, true);
    expect((await api.events.stats()).find((s) => s.eventId === own.id)).toEqual({ eventId: own.id, saves: 2, vouchers: 1, savesWeek: 1, vouchersWeek: 0, views: 0, viewsWeek: 0 });
  });
});

describe('event views', () => {
  it("count others' views of own events, never the organizer's own or sample events", async () => {
    await api.auth.signIn('info@club-n.de', 'secret1');
    const own = await api.events.create(newEvent());
    await api.events.viewed(own.id); // the club itself
    await api.auth.signOut();
    await api.events.viewed(own.id);
    await api.auth.signIn('mia@example.com', 'secret1');
    await api.events.viewed(own.id);
    await api.events.viewed('unknown-event');
    await api.auth.signIn('info@club-n.de', 'secret1');
    expect((await api.events.stats()).find((s) => s.eventId === own.id)).toMatchObject({ views: 2, viewsWeek: 2 });
  });
});

describe('hidden events and blocks', () => {
  it('are kept per person and need a session to change', async () => {
    expect(await api.hidden.list()).toEqual({ events: [], organizers: [] });
    await expect(api.hidden.set('event', 'the-party', true)).rejects.toMatchObject({ code: 'not_signed_in' });
    await api.auth.signIn('mia@example.com', 'secret1');
    await api.hidden.set('event', 'the-party', true);
    await api.hidden.set('event', 'the-party', true);
    await api.hidden.set('organizer', 'n-club', true);
    await api.hidden.set('organizer', 'kreativ-studio', true);
    await api.hidden.set('organizer', 'kreativ-studio', false);
    expect(await api.hidden.list()).toEqual({ events: ['the-party'], organizers: ['n-club'] });
    await api.auth.signIn('info@club-n.de', 'secret1');
    expect(await api.hidden.list()).toEqual({ events: [], organizers: [] });
  });
});

describe('likes and vouchers', () => {
  it('keeps likes per person', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    await api.likes.set('the-party', true);
    await api.likes.set('the-concert', true);
    await api.likes.set('the-concert', false);
    expect(await api.likes.list()).toEqual(['the-party']);
    await api.auth.signIn('info@club-n.de', 'secret1');
    expect(await api.likes.list()).toEqual([]);
  });

  it('claims a voucher once and returns its code', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    const first = await api.deals.claim('the-party');
    expect(first).toMatchObject({ eventId: 'the-party', code: 'drink up' });
    expect(await api.deals.claim('the-party')).toEqual(first);
    expect(await api.deals.claims()).toEqual([first]);
  });

  it('shows the voucher code only after claiming it', async () => {
    expect((await api.events.get('the-party'))?.deal?.code).toBeUndefined();
    await api.auth.signIn('mia@example.com', 'secret1');
    expect((await api.events.list()).find((e) => e.id === 'the-party')?.deal?.code).toBeUndefined();
    await api.deals.claim('the-party');
    expect((await api.events.get('the-party'))?.deal).toMatchObject({ title: 'Freigetränk', code: 'drink up' });
    // Signed out, the code is hidden again.
    await api.auth.signOut();
    expect((await api.events.get('the-party'))?.deal?.code).toBeUndefined();
  });

  it('refuses vouchers without a session or without a deal', async () => {
    await expectApiError(api.deals.claim('the-party'), 'not_signed_in');
    await api.auth.signIn('mia@example.com', 'secret1');
    await expectApiError(api.deals.claim('kunst-workshop'), 'not_allowed');
  });
});

describe('deleting the account', () => {
  it('needs a session', async () => {
    await expectApiError(api.auth.deleteAccount(), 'not_signed_in');
  });

  it("removes a company's account, organizer, events, likes and vouchers", async () => {
    await api.auth.signUp({ email: 'hallo@kulturkeller.de', password: 'supersecret', type: 'company', orgName: 'Kulturkeller' });
    const profile = await api.auth.verifySignUp('hallo@kulturkeller.de', '654321');
    const event = await api.events.create(newEvent());
    await api.likes.set('the-party', true);
    await api.deals.claim('the-party');

    await api.auth.deleteAccount();

    expect(await api.auth.currentProfile()).toBeNull();
    expect(await api.events.get(event.id)).toBeNull();
    expect(await api.organizers.get(profile.organizerId!)).toBeNull();
    expect(await api.events.list()).toHaveLength(listedSamples());
    // The e-mail is free again, and nothing personal comes back after signing up anew.
    await api.auth.signUp({ email: 'hallo@kulturkeller.de', password: 'supersecret', type: 'user' });
    await api.auth.verifySignUp('hallo@kulturkeller.de', '111111');
    expect(await api.likes.list()).toEqual([]);
    expect(await api.deals.claims()).toEqual([]);
  });

  it("keeps the sample organizer and other people's events", async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    const theirs = await api.events.create(newEvent({ title: 'Von Mia' }));
    await api.auth.signOut();
    await api.auth.signIn('info@club-n.de', 'secret1');
    await api.auth.deleteAccount();
    expect(await api.organizers.get('n-club')).toMatchObject({ name: 'Club N!' });
    expect(await api.events.get(theirs.id)).not.toBeNull();
    expect(await api.events.get('the-party')).not.toBeNull();
  });
});

describe('reports', () => {
  it('needs a session', async () => {
    await expectApiError(api.reports.send({ target: 'event', id: 'the-party', reason: 'scam' }), 'not_signed_in');
  });

  it('accepts reports of events and organizers that exist', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    await api.reports.send({ target: 'event', id: 'the-party', reason: 'scam', details: ' Fake ' });
    await api.reports.send({ target: 'organizer', id: organizers[0].id, reason: 'offensive' });
    await expectApiError(api.reports.send({ target: 'event', id: 'gibt-es-nicht', reason: 'other' }), 'not_allowed');
    await expectApiError(api.reports.send({ target: 'organizer', id: 'gibt-es-nicht', reason: 'other' }), 'not_allowed');
  });

  it('allows 20 new reports a day, and updating an open one after that', async () => {
    await api.auth.signIn('mia@example.com', 'secret1');
    const created = [];
    for (let i = 0; i < 20; i++) created.push(await api.events.create(newEvent({ title: `Event ${i}` })));
    for (const e of created) await api.reports.send({ target: 'event', id: e.id, reason: 'misleading' });
    await expectApiError(api.reports.send({ target: 'event', id: 'the-party', reason: 'scam' }), 'not_allowed');
    await api.reports.send({ target: 'event', id: created[0].id, reason: 'other' });
  });
});
