import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { eventImages, events as seedEvents, organizers, type HyveEvent, type Organizer } from '@/data/events';
import { defaultFilters, type Filters } from '@/lib/filters';

export type { Filters } from '@/lib/filters';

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

/** The parts of the state that survive an app restart (AsyncStorage; localStorage on the web). */
type Persisted = Pick<AppState, 'hasOnboarded' | 'profile' | 'filters' | 'liked' | 'created'>;

/**
 * Image sources that can't be stored reliably (bundled-asset ids change between builds, blob: URLs
 * die with the page) are swapped for the default photo when the state is restored.
 */
function restoreImage(image: HyveEvent['images'][number]): HyveEvent['images'][number] {
  if (
    image &&
    typeof image === 'object' &&
    !Array.isArray(image) &&
    typeof image.uri === 'string' &&
    !image.uri.startsWith('blob:')
  ) {
    return image;
  }
  return eventImages.workshop;
}

/** Created events come back with fresh organizer data (logos are bundled assets) and safe images. */
function restoreEvent(event: HyveEvent): HyveEvent {
  const known = organizers.find((o) => o.id === event.organizer.id);
  return {
    ...event,
    organizer: known ? { ...event.organizer, logo: known.logo } : { ...event.organizer, logo: undefined },
    images: event.images.length ? event.images.map(restoreImage) : [eventImages.workshop],
  };
}

/**
 * Client-side app state, kept between app starts. Authentication is mocked for now; swap `login` and
 * `completeRegistration` for calls to the Hyve Up backend once it is connected.
 */
export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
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
      // Forget everything personal; onboarding and filters stay.
      logout: () => set({ profile: null, draft: {}, liked: {}, created: [] }),
      setFilters: (filters) => set({ filters }),
      resetFilters: () => set({ filters: defaultFilters }),
      toggleLike: (eventId) => set({ liked: { ...get().liked, [eventId]: !get().liked[eventId] } }),
    }),
    {
      name: 'hyveup-app',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasOnboarded, profile, filters, liked, created }): Persisted => ({
        hasOnboarded,
        profile,
        filters,
        liked,
        created,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Persisted>;
        return {
          ...current,
          ...saved,
          filters: { ...defaultFilters, ...saved.filters },
          created: (saved.created ?? []).map(restoreEvent),
        };
      },
    },
  ),
);

/** Resolves once the saved state has been loaded (immediately if it already has). */
export function whenHydrated() {
  return new Promise<void>((resolve) => {
    if (useApp.persist.hasHydrated()) return resolve();
    const unsubscribe = useApp.persist.onFinishHydration(() => {
      unsubscribe();
      resolve();
    });
  });
}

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
