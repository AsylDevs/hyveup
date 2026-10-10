import { useMemo } from 'react';
import { create } from 'zustand';

import { events as seedEvents, type CategoryId, type HyveEvent } from '@/data/events';

export type AccountType = 'user' | 'company';

export type Profile = {
  firstName: string;
  lastName: string;
  username: string;
  bio: string;
  city: string;
  email: string;
  type: AccountType;
};

/** Values collected while stepping through registration. */
export type Draft = Partial<Profile> & { phone?: string; address?: string; birthday?: string };

export type Filters = {
  city: string;
  categories: CategoryId[];
  date: string | null;
  price: [number, number];
};

export const PRICE_MAX = 50;

const defaultFilters: Filters = { city: 'München', categories: [], date: null, price: [0, PRICE_MAX] };

type AppState = {
  hasOnboarded: boolean;
  profile: Profile | null;
  draft: Draft;
  filters: Filters;
  liked: Record<string, boolean>;
  /** Events created in this session via the Erstelle tab. */
  created: HyveEvent[];
  addEvent: (event: HyveEvent) => void;
  finishOnboarding: () => void;
  updateDraft: (patch: Draft) => void;
  login: (email: string) => void;
  completeRegistration: () => void;
  updateProfile: (patch: Partial<Profile>) => void;
  logout: () => void;
  setFilters: (filters: Filters) => void;
  resetFilters: () => void;
  toggleLike: (eventId: string) => void;
};

/** Demo profile used when someone logs in with an e-mail address. */
const demoProfile = (email: string): Profile => ({
  firstName: 'Emma',
  lastName: 'Schneider',
  username: 'emma99',
  bio: 'Love to meet new people!',
  city: 'München',
  email,
  type: 'user',
});

/**
 * Client-side app state. Authentication is mocked for now; swap `login` and
 * `completeRegistration` for calls to the Hyve Up backend once it is connected.
 */
export const useApp = create<AppState>((set, get) => ({
  hasOnboarded: false,
  profile: null,
  draft: {},
  filters: defaultFilters,
  liked: {},
  created: [],
  addEvent: (event) => set({ created: [event, ...get().created] }),
  finishOnboarding: () => set({ hasOnboarded: true }),
  updateDraft: (patch) => set({ draft: { ...get().draft, ...patch } }),
  login: (email) => set({ profile: demoProfile(email || 'emma.schneider@gmail.com'), hasOnboarded: true }),
  completeRegistration: () => {
    const d = get().draft;
    set({
      hasOnboarded: true,
      draft: {},
      profile: {
        firstName: d.firstName || (d.type === 'company' ? 'Club N' : 'Emma'),
        lastName: d.lastName || '',
        username: d.username || 'hyver',
        bio: d.bio || '',
        city: d.city || 'München',
        email: d.email || '',
        type: d.type || 'user',
      },
    });
  },
  updateProfile: (patch) => {
    const p = get().profile;
    if (p) set({ profile: { ...p, ...patch } });
  },
  logout: () => set({ profile: null }),
  setFilters: (filters) => set({ filters }),
  resetFilters: () => set({ filters: defaultFilters }),
  toggleLike: (eventId) => set({ liked: { ...get().liked, [eventId]: !get().liked[eventId] } }),
}));

/** All events: the ones created in this session first, then the seed data. */
export function useEvents() {
  const created = useApp((s) => s.created);
  return useMemo(() => (created.length ? [...created, ...seedEvents] : seedEvents), [created]);
}

export function findEvent(id: string | undefined) {
  return [...useApp.getState().created, ...seedEvents].find((e) => e.id === id);
}
