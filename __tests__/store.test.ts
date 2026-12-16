import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type * as StoreModule from '@/store/app';

type AsyncStorageType = typeof import('@react-native-async-storage/async-storage').default;

// Every test gets a fresh store, mock backend and storage, like a fresh app install.
let store: typeof StoreModule;
let storage: AsyncStorageType;

const ASYNC_STORAGE = '@react-native-async-storage/async-storage';

function loadModules() {
  const mod = require(ASYNC_STORAGE);
  storage = mod.default ?? mod;
  store = require('@/store/app');
}

beforeEach(() => {
  jest.resetModules();
  loadModules();
});

const app = () => store.useApp.getState();
const saved = async () => JSON.parse((await storage.getItem('hyveup-app')) ?? 'null');

describe('starting the app', () => {
  it('shows the sample events right away and loads them from the backend', async () => {
    expect(app().events.length).toBeGreaterThan(0);
    await store.startApp();
    await app().loadEvents();
    expect(app().eventsStatus).toBe('ready');
    expect(app().events.some((e) => e.id === 'the-party')).toBe(true);
  });

  it('keeps the events on screen when a reload fails', async () => {
    const { api } = require('@/api');
    const list = jest.spyOn(api.events, 'list').mockRejectedValueOnce(new Error('offline'));
    const before = app().events.length;
    await app().loadEvents();
    expect(list).toHaveBeenCalled();
    expect(app().eventsStatus).toBe('error');
    expect(app().events.length).toBe(before);
    await app().loadEvents();
    expect(app().eventsStatus).toBe('ready');
  });

  it('shows the error when the backend never answers, and takes a late answer', async () => {
    jest.useFakeTimers();
    try {
      const { api } = require('@/api');
      let answer: (events: unknown[]) => void = () => {};
      jest.spyOn(api.events, 'list').mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
      const loading = app().loadEvents();
      expect(app().eventsStatus).toBe('loading');
      jest.advanceTimersByTime(store.EVENTS_TIMEOUT_MS);
      expect(app().eventsStatus).toBe('error');
      answer([]);
      await loading;
      expect(app().eventsStatus).toBe('ready');
    } finally {
      jest.useRealTimers();
    }
  });

  it('reloads the events in the foreground only when they are old or failed', async () => {
    await store.startApp();
    await app().loadEvents();
    const { api } = require('@/api');
    const list = jest.spyOn(api.events, 'list');
    await app().refreshEvents();
    expect(list).not.toHaveBeenCalled();

    const now = Date.now();
    const clock = jest.spyOn(Date, 'now').mockReturnValue(now + store.EVENTS_STALE_MS);
    try {
      await app().refreshEvents();
      expect(list).toHaveBeenCalledTimes(1);
      expect(app().eventsStatus).toBe('ready');
    } finally {
      clock.mockRestore();
    }

    list.mockRejectedValueOnce(new Error('offline'));
    await app().loadEvents();
    expect(app().eventsStatus).toBe('error');
    await app().refreshEvents();
    expect(app().eventsStatus).toBe('ready');
  });

  it('fetches one event or organizer by id, null when it does not exist', async () => {
    await expect(store.fetchEvent('the-party')).resolves.toMatchObject({ id: 'the-party' });
    await expect(store.fetchEvent('gibt-es-nicht')).resolves.toBeNull();
    const club = await store.fetchOrganizer('n-club');
    expect(club.organizer?.id).toBe('n-club');
    expect(club.events.length).toBeGreaterThan(0);
    await expect(store.fetchOrganizer('gibt-es-nicht')).resolves.toMatchObject({ organizer: null });
  });

  it('reports an error (not "not found") when one event or organizer cannot be loaded', async () => {
    const { api } = require('@/api');
    jest.spyOn(api.events, 'get').mockRejectedValueOnce(new Error('offline'));
    await expect(store.fetchEvent('the-party')).rejects.toThrow('offline');
    jest.spyOn(api.organizers, 'get').mockRejectedValueOnce(new Error('offline'));
    await expect(store.fetchOrganizer('n-club')).rejects.toThrow('offline');
  });

  it('gives up on one event or organizer when the backend never answers', async () => {
    jest.useFakeTimers();
    try {
      const { api } = require('@/api');
      const { TimeoutError } = require('@/lib/withTimeout');
      jest.spyOn(api.events, 'get').mockReturnValueOnce(new Promise(() => {}));
      const event = store.fetchEvent('the-party');
      jest.spyOn(api.organizers, 'get').mockReturnValueOnce(new Promise(() => {}));
      const organizer = store.fetchOrganizer('n-club');
      jest.advanceTimersByTime(store.EVENTS_TIMEOUT_MS);
      await expect(event).rejects.toBeInstanceOf(TimeoutError);
      await expect(organizer).rejects.toBeInstanceOf(TimeoutError);
    } finally {
      jest.useRealTimers();
    }
  });

  it('restores the session after a restart', async () => {
    await store.startApp();
    await app().login('mia@example.com', 'secret1');
    // Restart: fresh modules (store, mock backend) on top of the same device storage.
    const kept = storage;
    jest.resetModules();
    jest.doMock(ASYNC_STORAGE, () => kept);
    try {
      loadModules();
      await store.startApp();
      expect(app().profile).toMatchObject({ email: 'mia@example.com' });
    } finally {
      jest.doMock(ASYNC_STORAGE, () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
    }
  });
});

describe('login and logout', () => {
  it('opens the demo user and marks onboarding as done', async () => {
    await app().login('mia@example.com', 'secret1');
    expect(app().hasOnboarded).toBe(true);
    expect(app().profile).toMatchObject({ type: 'user', firstName: 'Emma' });
  });

  it('reports wrong input as an error the screens can show', async () => {
    await expect(app().login('mia@example.com', '')).rejects.toMatchObject({ code: 'invalid_credentials' });
    expect(app().profile).toBeNull();
  });

  it('logout forgets personal data but keeps onboarding and filters', async () => {
    await app().login('mia@example.com', 'secret1');
    await app().toggleLike('the-party');
    await app().claimDeal('the-party');
    app().setFilters({ ...app().filters, categories: ['party'] });
    await app().logout();
    expect(app().profile).toBeNull();
    expect(app().liked).toEqual({});
    expect(app().claims).toEqual({});
    expect(app().hasOnboarded).toBe(true);
    expect(app().filters.categories).toEqual(['party']);
  });

  it('remembers looking around without an account until someone logs in or out', async () => {
    app().browseAsGuest();
    expect(app()).toMatchObject({ guest: true, hasOnboarded: true, profile: null });
    expect(await saved()).toMatchObject({ state: { guest: true } });
    await app().login('mia@example.com', 'secret1');
    expect(app().guest).toBe(false);
    app().browseAsGuest();
    await app().logout();
    expect(app().guest).toBe(false);
  });

  it('keeps what a guest saved and moves it into the account at login', async () => {
    app().browseAsGuest();
    await app().toggleLike('the-concert');
    expect(app().liked).toEqual({ 'the-concert': true });
    expect((await saved()).state.liked).toEqual({ 'the-concert': true });
    await app().login('mia@example.com', 'secret1');
    expect(app().liked['the-concert']).toBe(true);
    // Saved with the account, not only on the device.
    await app().logout();
    expect(app().liked).toEqual({});
    await app().login('mia@example.com', 'secret1');
    expect(app().liked['the-concert']).toBe(true);
  });

  it('moves a guest\'s saves into a new account at sign-up', async () => {
    app().browseAsGuest();
    await app().toggleLike('the-workshop');
    await app().toggleLike('the-party');
    await app().toggleLike('the-party');
    app().updateDraft({ type: 'user', firstName: 'Lea' });
    await app().signUp('lea@example.com', 'supersecret');
    await app().verifySignUp('123456');
    expect(app().liked).toEqual({ 'the-workshop': true });
    const { api } = require('@/api');
    expect(await api.likes.list()).toEqual(['the-workshop']);
  });

  it('loads likes and vouchers of the person who logs in', async () => {
    await app().login('mia@example.com', 'secret1');
    await app().toggleLike('the-party');
    await app().logout();
    await app().login('mia@example.com', 'secret1');
    expect(app().liked).toEqual({ 'the-party': true });
  });
});

describe('deleting the account', () => {
  it('deletes the account, its events and everything personal', async () => {
    app().updateDraft({ type: 'company', orgName: 'Kulturkeller' });
    await app().signUp('hallo@kulturkeller.de', 'supersecret');
    await app().verifySignUp('123456');
    const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, popular: _p, eventOfTheDay: _e, ...fields } = app().events[0];
    const created = await app().createEvent({ ...fields, title: 'Mein Event' });
    await app().claimDeal('the-party');

    await app().deleteAccount();

    expect(app().profile).toBeNull();
    expect(app().claims).toEqual({});
    await app().loadEvents();
    expect(app().events.some((e) => e.id === created.id)).toBe(false);
    expect((await saved()).state.profile).toBeNull();
  });
});

describe('registration', () => {
  it('signs up from the draft, checks the code and clears the draft at the end', async () => {
    app().updateDraft({ type: 'user', firstName: 'Mia', lastName: 'Test', username: 'mia', birthday: '01.02.1999' });
    await app().signUp('mia@example.com', 'supersecret');
    await expect(app().verifySignUp('12')).rejects.toMatchObject({ code: 'invalid_code' });
    await app().verifySignUp('123456');
    expect(app().profile).toMatchObject({ type: 'user', firstName: 'Mia', lastName: 'Test', email: 'mia@example.com' });
    await app().updateProfile({ city: 'Berlin' });
    app().finishRegistration();
    expect(app().draft).toEqual({});
    expect(app().profile?.city).toBe('Berlin');
  });

  // People leave for their mail app at the code step, and phones reload the page meanwhile.
  it('still takes the code after a restart in the middle of the sign-up', async () => {
    app().updateDraft({ type: 'company', orgName: 'Kulturkeller', phone: '089 1', address: 'Weg 1, 81539 München' });
    await app().signUp(' hallo@kulturkeller.de ', 'supersecret');
    const onDevice = JSON.stringify(await saved());
    expect(onDevice).toContain('hallo@kulturkeller.de');
    expect(JSON.stringify(await storage.getItem('hyveup-mock-backend')) + onDevice).not.toContain('supersecret');

    jest.resetModules();
    const kept = await Promise.all(['hyveup-app', 'hyveup-mock-backend'].map(async (k) => [k, await storage.getItem(k)] as const));
    loadModules();
    for (const [key, value] of kept) await storage.setItem(key, value ?? '');
    await store.useApp.persist.rehydrate();
    expect(app().draft).toEqual({});
    expect(app().pendingSignUp).toMatchObject({ email: 'hallo@kulturkeller.de', type: 'company' });
    await app().resendSignUpCode();
    await app().verifySignUp('123456');
    expect(app().profile).toMatchObject({ type: 'company', orgName: 'Kulturkeller' });
    expect(app().pendingSignUp).toBeNull();
  });

  it('a login with an unconfirmed address sends a new code and takes it', async () => {
    app().updateDraft({ type: 'user', firstName: 'Mia' });
    await app().signUp('mia@example.com', 'supersecret');
    app().forgetPendingSignUp();
    await expect(app().verifySignUp('123456')).rejects.toThrow('Bitte melde dich mit deiner E-Mail');
    const { api } = require('@/api');
    const resend = jest.spyOn(api.auth, 'resendSignUpCode').mockRejectedValueOnce(new Error('too soon'));
    await expect(app().login('mia@example.com', 'supersecret')).rejects.toMatchObject({ code: 'email_not_confirmed' });
    expect(resend).toHaveBeenCalledWith('mia@example.com');
    await app().verifySignUp('123456');
    expect(app().profile?.firstName).toBe('Mia');
  });

  it('logging in with another account forgets the open sign-up', async () => {
    await app().signUp('mia@example.com', 'supersecret');
    await app().login('emma@example.com', 'supersecret');
    expect(app().pendingSignUp).toBeNull();
  });

  it('creates a company with its own organizer', async () => {
    app().updateDraft({ type: 'company', orgName: 'Kulturkeller', phone: '089 1', address: 'Weg 1, 81539 München' });
    await app().signUp('hallo@kulturkeller.de', 'supersecret');
    await app().verifySignUp('123456');
    expect(app().profile).toMatchObject({ type: 'company', orgName: 'Kulturkeller', phone: '089 1' });
    expect(app().profile?.organizerId).toMatch(/^org-kulturkeller-/);
  });
});

describe('events, likes and vouchers', () => {
  it('toggles likes, also without an account', async () => {
    await app().toggleLike('the-party');
    expect(app().liked['the-party']).toBe(true);
    await app().toggleLike('the-party');
    expect(app().liked['the-party']).toBe(false);
  });

  it('counts an own save once, also after the events reload', async () => {
    const { likeCount } = require('@/lib/saved');
    const shown = () => {
      const party = app().events.find((e) => e.id === 'the-party')!;
      return likeCount(party.likes, !!app().liked['the-party'], !!app().likesCounted['the-party']);
    };
    await app().login('mia@example.com', 'secret1');
    await app().loadEvents();
    const before = shown();
    await app().toggleLike('the-party');
    expect(shown()).toBe(before + 1);
    // The backend's count now includes the save.
    await app().loadEvents();
    expect(shown()).toBe(before + 1);
    await app().toggleLike('the-party');
    expect(shown()).toBe(before);
  });

  it('puts created events first', async () => {
    await app().login('info@club-n.de', 'secret1');
    const { id: _id, organizer: _o, likes: _l, images: _i, feed: _f, popular: _p, eventOfTheDay: _e, ...fields } = app().events[0];
    const created = await app().createEvent({ ...fields, title: 'Mein Event' });
    expect(app().events[0]).toMatchObject({ id: created.id, title: 'Mein Event' });
    expect(created.organizer.id).toBe('n-club');
  });

  it('remembers claimed vouchers', async () => {
    await app().login('mia@example.com', 'secret1');
    const claim = await app().claimDeal('the-party');
    expect(app().claims['the-party']).toEqual(claim);
  });
});

describe('saved state', () => {
  it('saves the session but not the draft or the events', async () => {
    await app().login('mia@example.com', 'secret1');
    app().updateDraft({ firstName: 'Entwurf' });
    const { state, version } = await saved();
    expect(version).toBe(4);
    expect(state.profile.email).toBe('mia@example.com');
    expect(state.draft).toBeUndefined();
    expect(state.events).toBeUndefined();
  });

  it('migrates version 1, which kept created events in the app state', async () => {
    await storage.setItem(
      'hyveup-app',
      JSON.stringify({ state: { hasOnboarded: true, profile: null, filters: { city: 'Ulm' }, liked: { x: true }, created: [{ id: 'old' }] }, version: 1 }),
    );
    await store.useApp.persist.rehydrate();
    expect(app().hasOnboarded).toBe(true);
    expect(app().liked).toEqual({ x: true });
    expect(app().filters).toMatchObject({ city: 'Ulm', categories: [], date: null });
    expect((app() as unknown as { created?: unknown }).created).toBeUndefined();
  });
});

describe('hiding and blocking', () => {
  it('hides an event and blocks an organizer, saved with the account, and undoes both', async () => {
    await store.startApp();
    await app().login('mia@example.com', 'secret1');
    const party = app().events.find((e) => e.id === 'the-party')!;
    const other = party.organizer.id === 'n-club' ? 'kreativ-studio' : 'n-club';
    await app().setHidden('the-party', true);
    await app().setBlocked(other, true);
    expect(app().hidden).toEqual({ 'the-party': true });
    const saved1 = (await saved()).state;
    expect(saved1.hidden).toEqual({ 'the-party': true });
    expect(Object.keys(saved1.blocked)).toHaveLength(1);
    // Saved with the account: gone after logging out, back after logging in.
    await app().logout();
    expect(app().hidden).toEqual({});
    expect(app().blocked).toEqual({});
    await app().login('mia@example.com', 'secret1');
    expect(app().hidden).toEqual({ 'the-party': true });
    expect(app().blocked).toEqual({ [other]: true });
    await app().setHidden('the-party', false);
    await app().setBlocked(other, false);
    await app().logout();
    await app().login('mia@example.com', 'secret1');
    expect(app().hidden).toEqual({});
    expect(app().blocked).toEqual({});
  });

  it('takes what was hidden while signed out into the account', async () => {
    await store.startApp();
    await app().setHidden('the-party', true);
    expect(app().hidden).toEqual({ 'the-party': true });
    await app().login('mia@example.com', 'secret1');
    expect(app().hidden).toEqual({ 'the-party': true });
    await app().logout();
    await app().login('mia@example.com', 'secret1');
    expect(app().hidden).toEqual({ 'the-party': true });
  });

  it('takes lists from before the update into the account at the next start', async () => {
    await store.startApp();
    await app().login('mia@example.com', 'secret1');
    // A device that hid things while hidden events were only kept on the device (no hiddenOwner).
    const state = (await saved()).state;
    await storage.setItem('hyveup-app', JSON.stringify({ state: { ...state, hidden: { 'the-party': true }, hiddenOwner: undefined }, version: 3 }));
    const kept = storage;
    jest.resetModules();
    jest.doMock(ASYNC_STORAGE, () => kept);
    try {
      loadModules();
      await store.startApp();
      await new Promise((resolve) => setTimeout(resolve, 0));
      await app().logout();
      await app().login('mia@example.com', 'secret1');
      expect(app().hidden).toEqual({ 'the-party': true });
    } finally {
      jest.doMock(ASYNC_STORAGE, () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
    }
  });

  it('undoes the change when the account cannot save it', async () => {
    await store.startApp();
    await app().login('mia@example.com', 'secret1');
    const { api } = require('@/api') as typeof import('@/api');
    const spy = jest.spyOn(api.hidden, 'set').mockRejectedValueOnce(new Error('offline'));
    await expect(app().setHidden('the-party', true)).rejects.toThrow('offline');
    expect(app().hidden).toEqual({});
    spy.mockRestore();
  });

  it('sends a report through the backend', async () => {
    await store.startApp();
    await expect(app().report({ target: 'event', id: 'the-party', reason: 'scam' })).rejects.toMatchObject({ code: 'not_signed_in' });
    await app().login('mia@example.com', 'secret1');
    await app().report({ target: 'event', id: 'the-party', reason: 'scam' });
  });
});
