import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { api, type NewPhoto, type DealClaim, type EventStats, type NewEventInput, type Organizer, type Profile, type ReportInput, type SignUpInput } from '@/api';
import { events as sampleEvents, withoutDealCode, type HyveEvent } from '@/data/events';
import { defaultFilters, type Filters } from '@/lib/filters';
import { withoutHidden } from '@/lib/reports';

export type { AccountType, Profile } from '@/api';
export type { Filters } from '@/lib/filters';

/** Values collected while stepping through registration. Kept in memory only, never saved. */
export type Draft = Partial<Omit<SignUpInput, 'password'>>;

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

type AppState = {
  hasOnboarded: boolean;
  profile: Profile | null;
  draft: Draft;
  filters: Filters;
  liked: Record<string, boolean>;
  /** Claimed vouchers by event id. */
  claims: Record<string, DealClaim>;
  /** Events this person hid (after "Melden"), by id. Kept on the device. */
  hidden: Record<string, boolean>;
  /** Organizers this person blocked, by id: their events and profile no longer show. Kept on the device. */
  blocked: Record<string, boolean>;
  /** Events from the backend (cached for the map, list and feed). */
  events: HyveEvent[];
  eventsStatus: LoadStatus;

  /** Restores the session and loads events, likes and vouchers. Use `startApp()` instead. */
  start: () => Promise<void>;
  loadEvents: () => Promise<void>;
  finishOnboarding: () => void;
  updateDraft: (patch: Draft) => void;
  login: (email: string, password: string) => Promise<void>;
  loginWithProvider: (provider: 'google' | 'apple') => Promise<void>;
  /** Creates the account from the draft and sends the confirmation code. */
  signUp: (email: string, password: string) => Promise<void>;
  resendSignUpCode: () => Promise<void>;
  verifySignUp: (code: string) => Promise<void>;
  finishRegistration: () => void;
  updateProfile: (patch: Partial<Omit<Profile, 'id' | 'type' | 'photo'>>) => Promise<void>;
  /** Profile picture (people) or logo (companies); null removes it. */
  setPhoto: (photo: NewPhoto | null) => Promise<void>;
  logout: () => Promise<void>;
  /** Deletes the account for good, then forgets everything personal like `logout`. */
  deleteAccount: () => Promise<void>;
  setFilters: (filters: Filters) => void;
  resetFilters: () => void;
  toggleLike: (eventId: string) => Promise<void>;
  createEvent: (input: NewEventInput) => Promise<HyveEvent>;
  updateEvent: (id: string, input: NewEventInput) => Promise<HyveEvent>;
  deleteEvent: (id: string) => Promise<void>;
  claimDeal: (eventId: string) => Promise<DealClaim>;
  /** Sends a report; nothing is hidden here (use `setHidden` / `setBlocked`). */
  report: (input: ReportInput) => Promise<void>;
  setHidden: (eventId: string, hidden: boolean) => void;
  setBlocked: (organizerId: string, blocked: boolean) => void;
};

/** The parts of the state that survive an app restart (AsyncStorage; localStorage on the web). */
type Persisted = Pick<AppState, 'hasOnboarded' | 'profile' | 'filters' | 'liked' | 'claims' | 'hidden' | 'blocked'>;

export const useApp = create<AppState>()(
  persist(
    (set, get) => {
      /** Likes and vouchers belong to the signed-in person. */
      const loadPersonal = async () => {
        if (!get().profile) return set({ liked: {}, claims: {} });
        const [likes, claims] = await Promise.all([api.likes.list(), api.deals.claims()]);
        set({
          liked: Object.fromEntries(likes.map((id) => [id, true])),
          claims: Object.fromEntries(claims.map((c) => [c.eventId, c])),
        });
      };

      return {
        hasOnboarded: false,
        profile: null,
        draft: {},
        filters: defaultFilters,
        liked: {},
        claims: {},
        hidden: {},
        blocked: {},
        // The mock knows its sample events right away, so the first screen isn't empty.
        events: api.kind === 'mock' ? sampleEvents.map(withoutDealCode) : [],
        eventsStatus: 'idle',

        // Resolves once the session is known; events, likes and vouchers keep loading in the background.
        start: async () => {
          try {
            set({ profile: await api.auth.currentProfile() });
          } catch {
            // Offline: keep the saved profile.
          }
          void get().loadEvents();
          void loadPersonal().catch(() => {});
        },

        loadEvents: async () => {
          set({ eventsStatus: 'loading' });
          try {
            set({ events: await api.events.list(), eventsStatus: 'ready' });
          } catch {
            set({ eventsStatus: 'error' });
          }
        },

        finishOnboarding: () => set({ hasOnboarded: true }),
        updateDraft: (patch) => set({ draft: { ...get().draft, ...patch } }),

        login: async (email, password) => {
          const profile = await api.auth.signIn(email, password);
          set({ profile, hasOnboarded: true });
          await loadPersonal().catch(() => {});
        },

        loginWithProvider: async (provider) => {
          const profile = await api.auth.signInWithProvider(provider);
          set({ profile, hasOnboarded: true });
          await loadPersonal().catch(() => {});
        },

        signUp: async (email, password) => {
          const draft = { ...get().draft, email: email.trim() };
          await api.auth.signUp({ ...draft, email: draft.email, password, type: draft.type ?? 'user' });
          set({ draft });
        },

        resendSignUpCode: async () => {
          await api.auth.resendSignUpCode(get().draft.email ?? '');
        },

        verifySignUp: async (code) => {
          const profile = await api.auth.verifySignUp(get().draft.email ?? '', code);
          set({ profile, hasOnboarded: true, liked: {}, claims: {} });
        },

        finishRegistration: () => set({ draft: {} }),

        updateProfile: async (patch) => {
          set({ profile: await api.auth.updateProfile(patch) });
        },

        setPhoto: async (photo) => {
          const profile = await api.auth.setPhoto(photo);
          set({ profile });
          // Event cards and the organizer page show a company's logo.
          if (profile.type === 'company') void get().loadEvents();
        },

        // Forget everything personal; onboarding and filters stay.
        logout: async () => {
          await api.auth.signOut().catch(() => {});
          set({ profile: null, draft: {}, liked: {}, claims: {} });
        },

        deleteAccount: async () => {
          await api.auth.deleteAccount();
          set({ profile: null, draft: {}, liked: {}, claims: {}, hidden: {}, blocked: {} });
          // The account's own events are gone too.
          void get().loadEvents();
        },

        setFilters: (filters) => set({ filters }),
        resetFilters: () => set({ filters: defaultFilters }),

        toggleLike: async (eventId) => {
          const liked = !get().liked[eventId];
          set({ liked: { ...get().liked, [eventId]: liked } });
          if (!get().profile) return;
          try {
            await api.likes.set(eventId, liked);
          } catch {
            set({ liked: { ...get().liked, [eventId]: !liked } });
          }
        },

        createEvent: async (input) => {
          const event = await api.events.create(input);
          set({ events: [event, ...get().events.filter((e) => e.id !== event.id)] });
          return event;
        },

        updateEvent: async (id, input) => {
          const event = await api.events.update(id, input);
          set({ events: get().events.map((e) => (e.id === id ? event : e)) });
          if (!event.deal) {
            const { [id]: _, ...claims } = get().claims;
            set({ claims });
          }
          return event;
        },

        deleteEvent: async (id) => {
          await api.events.remove(id);
          const { [id]: _like, ...liked } = get().liked;
          const { [id]: _claim, ...claims } = get().claims;
          set({ events: get().events.filter((e) => e.id !== id), liked, claims });
        },

        claimDeal: async (eventId) => {
          const claim = await api.deals.claim(eventId);
          set({ claims: { ...get().claims, [eventId]: claim } });
          return claim;
        },

        report: (input) => api.reports.send(input),

        setHidden: (eventId, hidden) => {
          const { [eventId]: _, ...rest } = get().hidden;
          set({ hidden: hidden ? { ...rest, [eventId]: true } : rest });
        },

        setBlocked: (organizerId, blocked) => {
          const { [organizerId]: _, ...rest } = get().blocked;
          set({ blocked: blocked ? { ...rest, [organizerId]: true } : rest });
        },
      };
    },
    {
      name: 'hyveup-app',
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasOnboarded, profile, filters, liked, claims, hidden, blocked }): Persisted => ({
        hasOnboarded,
        profile,
        filters,
        liked,
        claims,
        hidden,
        blocked,
      }),
      // v1 kept created events in the app state; they now live in the backend. v3 added hidden and
      // blocked (empty when missing, see merge).
      migrate: (saved) => {
        const { created: _created, ...rest } = (saved ?? {}) as Partial<Persisted> & { created?: unknown };
        return rest as Persisted;
      },
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Persisted>;
        return { ...current, ...saved, filters: { ...defaultFilters, ...saved.filters }, claims: saved.claims ?? {}, hidden: saved.hidden ?? {}, blocked: saved.blocked ?? {} };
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

let started: Promise<void> | null = null;

/** Loads the saved state, then the session and data from the backend. Runs once per app start. */
export function startApp() {
  started ??= whenHydrated().then(() => useApp.getState().start());
  return started;
}

/** Events for the map, list and feed, without the ones this person hid or blocked. */
export function useEvents() {
  const events = useApp((s) => s.events);
  const hidden = useApp((s) => s.hidden);
  const blocked = useApp((s) => s.blocked);
  return useMemo(() => withoutHidden(events, hidden, blocked), [events, hidden, blocked]);
}

/** One event: from the loaded list, or fetched by id (deep links). `undefined` while loading, `null` if missing. */
export function useEvent(id: string | undefined) {
  const cached = useApp((s) => s.events.find((e) => e.id === id));
  const [fetched, setFetched] = useState<{ id: string; event: HyveEvent | null } | null>(null);

  useEffect(() => {
    if (cached || !id) return;
    let active = true;
    api.events
      .get(id)
      .catch(() => null)
      .then((event) => {
        if (active) setFetched({ id, event });
      });
    return () => {
      active = false;
    };
  }, [cached, id]);

  if (cached) return cached;
  if (!id) return null;
  return fetched?.id === id ? fetched.event : undefined;
}

/** An organizer with their events. `organizer` is `undefined` while loading, `null` if missing. */
export function useOrganizer(id: string | undefined) {
  const events = useApp((s) => s.events);
  const [result, setResult] = useState<{ id: string; organizer: Organizer | null; events: HyveEvent[] } | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    Promise.all([api.organizers.get(id), api.events.list({ organizerId: id })])
      .catch((): [Organizer | null, HyveEvent[]] => [null, []])
      .then(([organizer, list]) => {
        if (active) setResult({ id, organizer, events: list });
      });
    return () => {
      active = false;
    };
    // Reload when the event list changes, e.g. after creating an event.
  }, [id, events]);

  const hidden = useApp((s) => s.hidden);
  const visible = useMemo(() => (result ? result.events.filter((e) => !hidden[e.id]) : []), [result, hidden]);

  if (!id) return { organizer: null, events: [] as HyveEvent[] };
  if (result?.id !== id) return { organizer: undefined, events: [] as HyveEvent[] };
  return { organizer: result.organizer, events: visible };
}

/**
 * Saves and claimed vouchers of the signed-in person's own events, by event id. Reloads when the
 * event list changes; undefined while loading, empty when it can't be loaded (the numbers are a
 * bonus, so a failure only hides them).
 */
export function useEventStats(): Record<string, EventStats> | undefined {
  const events = useApp((s) => s.events);
  const profileId = useApp((s) => s.profile?.id);
  const [result, setResult] = useState<{ key: string; stats: Record<string, EventStats> } | null>(null);
  const key = profileId ?? '';

  useEffect(() => {
    if (!key) return;
    let active = true;
    api.events
      .stats()
      .catch((): EventStats[] => [])
      .then((list) => {
        if (active) setResult({ key, stats: Object.fromEntries(list.map((s) => [s.eventId, s])) });
      });
    return () => {
      active = false;
    };
  }, [key, events]);

  return result?.key === key ? result.stats : undefined;
}
