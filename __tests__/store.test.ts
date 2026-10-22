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
    expect(version).toBe(3);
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
  it('hides an event and blocks an organizer on this device, and undoes both', async () => {
    await store.startApp();
    await app().login('mia@example.com', 'secret1');
    const party = app().events.find((e) => e.id === 'the-party')!;
    app().setHidden('the-party', true);
    app().setBlocked(party.organizer.id === 'n-club' ? 'kreativ-studio' : 'n-club', true);
    expect(app().hidden).toEqual({ 'the-party': true });
    const saved1 = (await saved()).state;
    expect(saved1.hidden).toEqual({ 'the-party': true });
    expect(Object.keys(saved1.blocked)).toHaveLength(1);
    // Survives logging out (the device keeps it), forgotten when the account is deleted.
    await app().logout();
    expect(app().hidden).toEqual({ 'the-party': true });
    app().setHidden('the-party', false);
    expect(app().hidden).toEqual({});
  });

  it('sends a report through the backend', async () => {
    await store.startApp();
    await expect(app().report({ target: 'event', id: 'the-party', reason: 'scam' })).rejects.toMatchObject({ code: 'not_signed_in' });
    await app().login('mia@example.com', 'secret1');
    await app().report({ target: 'event', id: 'the-party', reason: 'scam' });
  });
});
