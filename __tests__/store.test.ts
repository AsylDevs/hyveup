import { beforeEach, describe, expect, it } from '@jest/globals';

import { events } from '@/data/events';
import { accountOrganizer, findEvent, useApp } from '@/store/app';

const initial = useApp.getState();

beforeEach(() => {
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
