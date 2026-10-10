import { beforeEach, describe, expect, it } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { eventImages, events, organizers } from '@/data/events';
import { accountOrganizer, findEvent, useApp } from '@/store/app';

const initial = useApp.getState();

beforeEach(async () => {
  await AsyncStorage.clear();
  useApp.setState(initial, true);
});

describe('login', () => {
  it('opens the demo user for any e-mail', () => {
    useApp.getState().login('mia@example.com');
    const { profile, hasOnboarded } = useApp.getState();
    expect(hasOnboarded).toBe(true);
    expect(profile).toMatchObject({ type: 'user', firstName: 'Emma', email: 'mia@example.com' });
  });

  it('opens the Club N! company account for its e-mail', () => {
    useApp.getState().login('  INFO@club-n.de ');
    const profile = useApp.getState().profile!;
    expect(profile).toMatchObject({ type: 'company', orgName: 'Club N!', organizerId: 'n-club' });
    expect(accountOrganizer(profile)).toMatchObject({ id: 'n-club', verified: true });
  });

  it('logs out', () => {
    useApp.getState().login('mia@example.com');
    useApp.getState().logout();
    expect(useApp.getState().profile).toBeNull();
  });
});

describe('registration', () => {
  it('creates a user profile from the draft', () => {
    const app = useApp.getState();
    app.updateDraft({ type: 'user', firstName: 'Mia', lastName: 'Test', username: 'mia' });
    app.updateDraft({ email: 'mia@example.com', city: 'Berlin' });
    app.completeRegistration();
    const { profile, draft } = useApp.getState();
    expect(draft).toEqual({});
    expect(profile).toMatchObject({ type: 'user', firstName: 'Mia', lastName: 'Test', city: 'Berlin', email: 'mia@example.com' });
  });

  it('creates an unverified company that publishes under its own name', () => {
    const app = useApp.getState();
    app.updateDraft({ type: 'company', orgName: 'Kulturkeller', phone: '089 1', address: 'Weg 1, 81539 München' });
    app.updateDraft({ email: 'hallo@kulturkeller.de' });
    app.completeRegistration();
    const profile = useApp.getState().profile!;
    expect(profile).toMatchObject({ type: 'company', firstName: 'Kulturkeller', orgName: 'Kulturkeller', lastName: '' });
    expect(accountOrganizer(profile)).toMatchObject({ id: 'me', name: 'Kulturkeller', verified: false, phone: '089 1' });
  });
});

describe('profile, likes and events', () => {
  it('updates the profile', () => {
    useApp.getState().login('mia@example.com');
    useApp.getState().updateProfile({ city: 'Hamburg' });
    expect(useApp.getState().profile?.city).toBe('Hamburg');
  });

  it('toggles likes', () => {
    useApp.getState().toggleLike('the-party');
    expect(useApp.getState().liked['the-party']).toBe(true);
    useApp.getState().toggleLike('the-party');
    expect(useApp.getState().liked['the-party']).toBe(false);
  });

  it('puts created events first and finds them', () => {
    const created = { ...events[0], id: 'mine-1', title: 'Mein Event' };
    useApp.getState().addEvent(created);
    expect(useApp.getState().created[0].id).toBe('mine-1');
    expect(findEvent('mine-1')?.title).toBe('Mein Event');
    expect(findEvent('the-party')?.title).toBe('The Party');
    expect(findEvent('missing')).toBeUndefined();
  });
});

describe('saved state', () => {
  const read = async () => JSON.parse((await AsyncStorage.getItem('hyveup-app')) ?? 'null');

  it('saves the session but not the registration draft', async () => {
    useApp.getState().login('mia@example.com');
    useApp.getState().updateDraft({ firstName: 'Entwurf' });
    const saved = await read();
    expect(saved.state.profile.email).toBe('mia@example.com');
    expect(saved.state.draft).toBeUndefined();
  });

  it('logout forgets personal data but keeps onboarding and filters', () => {
    const app = useApp.getState();
    app.login('mia@example.com');
    app.toggleLike('the-party');
    app.addEvent({ ...events[0], id: 'mine-2' });
    app.setFilters({ ...app.filters, categories: ['party'] });
    useApp.getState().logout();
    const state = useApp.getState();
    expect(state.profile).toBeNull();
    expect(state.liked).toEqual({});
    expect(state.created).toEqual([]);
    expect(state.hasOnboarded).toBe(true);
    expect(state.filters.categories).toEqual(['party']);
  });

  it('restores created events with safe images and current organizer logos', async () => {
    const stored = {
      ...events[0],
      id: 'mine-3',
      organizer: { id: 'n-club', name: 'Club N!', logo: 12345 },
      images: [{ uri: 'blob:http://localhost/abc' }, { uri: 'https://example.com/a.jpg' }, 42],
    };
    await AsyncStorage.setItem(
      'hyveup-app',
      JSON.stringify({ state: { hasOnboarded: true, profile: null, filters: { city: 'Ulm' }, liked: {}, created: [stored] }, version: 1 }),
    );
    await useApp.persist.rehydrate();
    const state = useApp.getState();
    const restored = state.created[0];
    expect(restored.images[0]).toBe(eventImages.workshop);
    expect(restored.images[1]).toEqual({ uri: 'https://example.com/a.jpg' });
    expect(restored.images[2]).toBe(eventImages.workshop);
    expect(restored.organizer.logo).toBe(organizers[0].logo);
    expect(state.filters).toMatchObject({ city: 'Ulm', categories: [], date: null });
  });
});
