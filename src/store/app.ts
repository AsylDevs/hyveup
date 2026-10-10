import { useMemo } from 'react';
import { create } from 'zustand';

import { events as seedEvents, organizers, type CategoryId, type HyveEvent, type Organizer } from '@/data/events';

export type AccountType = 'user' | 'company';

export type Profile = {
  firstName: string;
  lastName: string;
  username: string;
  bio: string;
  city: string;
  email: string;
  type: AccountType;
  /** Company accounts: "Name der Veranstaltungsorganisation" and contact details. */
  orgName?: string;
  phone?: string;
  address?: string;
  /** Company accounts that belong to a known organizer (e.g. the Club N! demo login). */
  organizerId?: string;
};

/** Values collected while stepping through registration. */
export type Draft = Partial<Profile> & { birthday?: string };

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

/** Logging in with an organizer's e-mail (e.g. info@club-n.de) opens that organizer's company account. */
const organizerProfile = (org: Organizer): Profile => ({
  firstName: org.name,
  lastName: '',
  username: org.id,
  bio: '',
  city: org.address?.split(' ').pop() ?? 'München',
  email: org.email ?? '',
  type: 'company',
  orgName: org.name,
  phone: org.phone,
  address: org.address,
  organizerId: org.id,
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
  login: (email) => {
    const address = email.trim().toLowerCase();
    const org = organizers.find((o) => o.email?.toLowerCase() === address);
    set({ profile: org ? organizerProfile(org) : demoProfile(email || 'emma.schneider@gmail.com'), hasOnboarded: true });
  },
  completeRegistration: () => {
    const d = get().draft;
    const company = d.type === 'company';
    set({
      hasOnboarded: true,
      draft: {},
      profile: {
        firstName: (company ? d.orgName : d.firstName) || (company ? 'Mein Unternehmen' : 'Emma'),
        lastName: company ? '' : d.lastName || '',
        username: d.username || 'hyver',
        bio: d.bio || '',
        city: d.city || 'München',
        email: d.email || '',
        type: d.type || 'user',
        ...(company ? { orgName: d.orgName, phone: d.phone, address: d.address } : null),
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

/** The organizer a company account publishes as; events it creates carry this organizer. */
export function accountOrganizer(profile: Profile): Organizer {
  const known = organizers.find((o) => o.id === profile.organizerId);
  return {
    id: profile.organizerId ?? 'me',
    name: profile.orgName || profile.firstName || 'Mein Unternehmen',
    phone: profile.phone,
    email: profile.email || undefined,
    address: profile.address,
    verified: known?.verified ?? false,
    logo: known?.logo,
  };
}
