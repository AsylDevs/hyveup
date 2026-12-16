import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { api, ApiError, type NewPhoto, type DealClaim, type EventStats, type NewEventInput, type Organizer, type Profile, type ReportInput, type SignUpInput } from '@/api';
import { rebaseSamples } from '@/lib/upcoming';
import { events as sampleEvents, withoutDealCode, type HyveEvent } from '@/data/events';
import { defaultFilters, type Filters } from '@/lib/filters';
import { restorePending, type PendingSignUp } from '@/lib/pendingSignUp';
import { withoutHidden } from '@/lib/reports';
import { isSample } from '@/lib/sample';
import { track } from '@/lib/track';
import { withTimeout } from '@/lib/withTimeout';

export type { AccountType, Profile } from '@/api';
export type { Filters } from '@/lib/filters';

/** Values collected while stepping through registration. Kept in memory only, never saved. */
export type Draft = Partial<Omit<SignUpInput, 'password'>>;

const NO_PENDING_SIGN_UP =
  'Bitte melde dich mit deiner E-Mail und deinem Passwort an, dann schicken wir dir einen neuen Code.';

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

/** After this long without an answer, the event screens show the error with "Erneut versuchen". */
export const EVENTS_TIMEOUT_MS = 20_000;

/** Coming back to the app after this long reloads the events (new events, changed times). */
export const EVENTS_STALE_MS = 5 * 60_000;

type AppState = {
  hasOnboarded: boolean;
  /**
   * Looking around without an account ("Ohne Konto umsehen" on the login screen): the app opens on
   * the map instead of the login screen. Saving, vouchers, creating and Profil ask to log in.
   */
  guest: boolean;
  profile: Profile | null;
  draft: Draft;
  /** A sign-up waiting for its e-mail code; survives a reload or restart (see `lib/pendingSignUp.ts`). */
  pendingSignUp: PendingSignUp | null;
  filters: Filters;
  liked: Record<string, boolean>;
  /**
   * Events whose loaded `likes` count already includes this person's save (the database counts
   * everyone's), so the feed doesn't count it twice. In memory only.
   */
  likesCounted: Record<string, boolean>;
  /** Claimed vouchers by event id. */
  claims: Record<string, DealClaim>;
  /**
   * Events this person hid (after "Melden"), by id. Saved with the account when signed in, on the
   * device otherwise (and taken into the account at the next login).
   */
  hidden: Record<string, boolean>;
  /** Organizers this person blocked, by id: their events and profile no longer show. Saved like `hidden`. */
  blocked: Record<string, boolean>;
  /**
   * The account `hidden` and `blocked` were last loaded from. When someone else (or nobody) is
   * recorded, the lists on this device were made signed out (or before they were saved with the
   * account) and are added to the account at the next load.
   */
  hiddenOwner: string | null;
  /** Events from the backend (cached for the map, list and feed). */
  events: HyveEvent[];
  eventsStatus: LoadStatus;
  /** When the events last loaded (ms), 0 before that. In memory only. */
  eventsLoadedAt: number;

  /** Restores the session and loads events, likes and vouchers. Use `startApp()` instead. */
  start: () => Promise<void>;
  loadEvents: () => Promise<void>;
  /**
   * Reloads the events when the last load failed or is older than `EVENTS_STALE_MS`: called when
   * the app comes back to the foreground and when the browser is back online.
   */
  refreshEvents: () => Promise<void>;
  finishOnboarding: () => void;
  /** "Ohne Konto umsehen": remember the choice so the next start opens the map. */
  browseAsGuest: () => void;
  updateDraft: (patch: Draft) => void;
  login: (email: string, password: string) => Promise<void>;
  loginWithProvider: (provider: 'google' | 'apple') => Promise<void>;
  /** Creates the account from the draft and sends the confirmation code. */
  signUp: (email: string, password: string) => Promise<void>;
  resendSignUpCode: () => Promise<void>;
  /** Leaves the code screen for good (back after a restart), so the next start doesn't open it again. */
  forgetPendingSignUp: () => void;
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
  /** Hides an event or shows it again; saved with the account when signed in (undone if that fails). */
  setHidden: (eventId: string, hidden: boolean) => Promise<void>;
  setBlocked: (organizerId: string, blocked: boolean) => Promise<void>;
};

/** The parts of the state that survive an app restart (AsyncStorage; localStorage on the web). */
type Persisted = Pick<AppState, 'hasOnboarded' | 'guest' | 'profile' | 'filters' | 'liked' | 'claims' | 'hidden' | 'blocked' | 'hiddenOwner' | 'pendingSignUp'>;

export const useApp = create<AppState>()(
  persist(
    (set, get) => {
      /** Likes, vouchers, hidden events and blocks belong to the signed-in person. */
      const loadPersonal = async () => {
        if (!get().profile) return set({ liked: {}, claims: {} });
        const hiddenDone = loadHidden().catch(() => {});
        const [likes, claims] = await Promise.all([api.likes.list(), api.deals.claims()]);
        const liked = Object.fromEntries(likes.map((id) => [id, true]));
        set({
          liked,
          likesCounted: liked,
          claims: Object.fromEntries(claims.map((c) => [c.eventId, c])),
        });
        await hiddenDone;
      };

      /**
       * Loads the account's hidden events and blocks. What was hidden on this device while signed
       * out is added to the account first; otherwise the account's list wins, so undoing something
       * on another device sticks.
       */
      const loadHidden = async () => {
        const owner = get().profile?.id;
        if (!owner) return;
        const takeLocal = get().hiddenOwner !== owner;
        const saved = await api.hidden.list();
        const local = { hidden: get().hidden, blocked: get().blocked };
        const hidden = toSet(saved.events);
        const blocked = toSet(saved.organizers);
        if (takeLocal) {
          const missing = [
            ...Object.keys(local.hidden).filter((id) => !hidden[id]).map((id) => ['event', id] as const),
            ...Object.keys(local.blocked).filter((id) => !blocked[id]).map((id) => ['organizer', id] as const),
          ];
          // Best effort: what fails stays on the device for now.
          await Promise.all(missing.map(([target, id]) => api.hidden.set(target, id, true).catch(() => {})));
          Object.assign(hidden, local.hidden);
          Object.assign(blocked, local.blocked);
        }
        if (get().profile?.id === owner) set({ hidden, blocked, hiddenOwner: owner });
      };

      /**
       * Events saved while signed out (a guest's hearts in Entdecke, kept on the device). Read
       * them before the profile is set; `keepGuestSaves` moves them into the account.
       */
      const guestSaves = () => (get().profile ? [] : Object.keys(get().liked).filter((id) => get().liked[id]));

      /**
       * Saves a guest's events with the account they just logged into or created (saving one the
       * account already has is fine); a save that fails is dropped, so the heart shows the truth.
       * The counts on screen stay as loaded until the next reload, which includes these saves.
       */
      const keepGuestSaves = async (ids: string[]) => {
        const owner = get().profile?.id;
        if (!owner || !ids.length) return;
        const saved = await Promise.all(ids.map((id) => api.likes.set(id, true).then(() => id, () => null)));
        if (get().profile?.id !== owner) return;
        set({ liked: { ...get().liked, ...toSet(saved.filter((id): id is string => !!id)) } });
      };

      /** Changes one entry of `hidden` or `blocked` right away and saves it with the account. */
      const toggleHidden = async (key: 'hidden' | 'blocked', id: string, on: boolean) => {
        const update = (value: boolean) => {
          const { [id]: _, ...rest } = get()[key];
          set({ [key]: value ? { ...rest, [id]: true } : rest });
        };
        const before = !!get()[key][id];
        update(on);
        if (!get().profile || before === on) return;
        try {
          await api.hidden.set(key === 'hidden' ? 'event' : 'organizer', id, on);
        } catch (error) {
          update(before);
          throw error;
        }
      };

      return {
        hasOnboarded: false,
        guest: false,
        profile: null,
        draft: {},
        pendingSignUp: null,
        filters: defaultFilters,
        liked: {},
        likesCounted: {},
        claims: {},
        hidden: {},
        blocked: {},
        hiddenOwner: null,
        // The mock knows its sample events right away, so the first screen isn't empty.
        events: api.kind === 'mock' ? rebaseSamples(sampleEvents).map(withoutDealCode) : [],
        eventsStatus: 'idle',
        eventsLoadedAt: 0,

        // Resolves once the session is known; events, likes and vouchers keep loading in the background.
        start: async () => {
          // Events don't wait for the session: if that hangs (offline), the screens can still show loading and the error.
          void get().loadEvents();
          try {
            set({ profile: await api.auth.currentProfile() });
          } catch {
            // Offline: keep the saved profile.
          }
          void loadPersonal().catch(() => {});
        },

        loadEvents: async () => {
          set({ eventsStatus: 'loading' });
          // A request that hangs (bad mobile network) must not leave the screens loading forever: show
          // the error after a while so "Erneut versuchen" appears; a late answer still counts.
          const timer = setTimeout(() => {
            if (get().eventsStatus === 'loading') set({ eventsStatus: 'error' });
          }, EVENTS_TIMEOUT_MS);
          try {
            const events = await api.events.list();
            // The counts include this person's saves as far as the backend knows them.
            set({ events, eventsStatus: 'ready', eventsLoadedAt: Date.now(), likesCounted: { ...get().liked } });
          } catch {
            set({ eventsStatus: 'error' });
          } finally {
            clearTimeout(timer);
          }
        },

        refreshEvents: async () => {
          const { eventsStatus, eventsLoadedAt } = get();
          if (eventsStatus === 'idle' || eventsStatus === 'loading') return;
          if (eventsStatus === 'error' || Date.now() - eventsLoadedAt >= EVENTS_STALE_MS) await get().loadEvents();
        },

        finishOnboarding: () => {
          track('onboarding_done');
          set({ hasOnboarded: true });
        },
        browseAsGuest: () => {
          track('onboarding_done');
          set({ hasOnboarded: true, guest: true });
        },
        updateDraft: (patch) => set({ draft: { ...get().draft, ...patch } }),

        login: async (email, password) => {
          const profile = await api.auth.signIn(email, password).catch(async (error) => {
            // The sign-up was never finished: send a new code; the login screen opens the code step.
            if (error instanceof ApiError && error.code === 'email_not_confirmed') {
              const before = get().pendingSignUp;
              set({ pendingSignUp: { email, type: before?.email === email ? before.type : undefined, at: Date.now() } });
              // Refused when a code went out moments ago: that one still works.
              await api.auth.resendSignUpCode(email).catch(() => {});
            }
            throw error;
          });
          const saves = guestSaves();
          set({ profile, pendingSignUp: null, hasOnboarded: true, guest: false });
          await loadPersonal().catch(() => {});
          await keepGuestSaves(saves);
        },

        loginWithProvider: async (provider) => {
          const profile = await api.auth.signInWithProvider(provider);
          const saves = guestSaves();
          set({ profile, pendingSignUp: null, hasOnboarded: true, guest: false });
          await loadPersonal().catch(() => {});
          await keepGuestSaves(saves);
        },

        signUp: async (email, password) => {
          const draft = { ...get().draft, email: email.trim() };
          await api.auth.signUp({ ...draft, email: draft.email, password, type: draft.type ?? 'user' });
          track('signup_code_sent');
          set({ draft, pendingSignUp: { email: draft.email, type: draft.type ?? 'user', at: Date.now() } });
        },

        resendSignUpCode: async () => {
          const pending = get().pendingSignUp;
          if (!pending) throw new ApiError(NO_PENDING_SIGN_UP, 'not_allowed');
          await api.auth.resendSignUpCode(pending.email);
          set({ pendingSignUp: { ...pending, at: Date.now() } });
        },

        forgetPendingSignUp: () => set({ pendingSignUp: null }),

        verifySignUp: async (code) => {
          const pending = get().pendingSignUp;
          if (!pending) throw new ApiError(NO_PENDING_SIGN_UP, 'not_allowed');
          const profile = await api.auth.verifySignUp(pending.email, code);
          track('signup_done');
          const saves = guestSaves();
          set({ profile, pendingSignUp: null, hasOnboarded: true, guest: false, liked: {}, likesCounted: {}, claims: {} });
          // A new account: take along what was saved and hidden on this device.
          await Promise.all([loadHidden().catch(() => {}), keepGuestSaves(saves)]);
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

        // Forget everything personal (hidden events and blocks are saved with the account); onboarding
        // and filters stay.
        logout: async () => {
          await api.auth.signOut().catch(() => {});
          set({ profile: null, pendingSignUp: null, guest: false, draft: {}, liked: {}, likesCounted: {}, claims: {}, hidden: {}, blocked: {}, hiddenOwner: null });
        },

        deleteAccount: async () => {
          await api.auth.deleteAccount();
          set({ profile: null, pendingSignUp: null, guest: false, draft: {}, liked: {}, likesCounted: {}, claims: {}, hidden: {}, blocked: {}, hiddenOwner: null });
          // The account's own events are gone too.
          void get().loadEvents();
        },

        setFilters: (filters) => set({ filters }),
        resetFilters: () => set({ filters: defaultFilters }),

        toggleLike: async (eventId) => {
          const liked = !get().liked[eventId];
          set({ liked: { ...get().liked, [eventId]: liked } });
          if (liked) track('event_save');
          if (!get().profile) return;
          try {
            await api.likes.set(eventId, liked);
          } catch {
            set({ liked: { ...get().liked, [eventId]: !liked } });
          }
        },

        createEvent: async (input) => {
          const event = await api.events.create(input);
          track('event_create');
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
          track('voucher_claim');
          set({ claims: { ...get().claims, [eventId]: claim } });
          return claim;
        },

        report: (input) => api.reports.send(input),

        setHidden: (eventId, hidden) => toggleHidden('hidden', eventId, hidden),
        setBlocked: (organizerId, blocked) => toggleHidden('blocked', organizerId, blocked),
      };
    },
    {
      name: 'hyveup-app',
      version: 4,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasOnboarded, guest, profile, filters, liked, claims, hidden, blocked, hiddenOwner, pendingSignUp }): Persisted => ({
        hasOnboarded,
        guest,
        profile,
        // A search is for now: after a restart the map shows everything again.
        filters: { ...filters, query: '' },
        liked,
        claims,
        hidden,
        blocked,
        hiddenOwner,
        pendingSignUp,
      }),
      // v1 kept created events in the app state; they now live in the backend. v3 added hidden and
      // blocked (empty when missing, see merge); hiddenOwner is null when missing, so lists hidden
      // before they were saved with the account are added to it. v4 added pendingSignUp (null when missing).
      migrate: (saved) => {
        const { created: _created, ...rest } = (saved ?? {}) as Partial<Persisted> & { created?: unknown };
        return rest as Persisted;
      },
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<Persisted>;
        return { ...current, ...saved, guest: saved.guest ?? false, filters: { ...defaultFilters, ...saved.filters }, claims: saved.claims ?? {}, hidden: saved.hidden ?? {}, blocked: saved.blocked ?? {}, hiddenOwner: saved.hiddenOwner ?? null, pendingSignUp: restorePending(saved.pendingSignUp) };
      },
    },
  ),
);

const toSet = (ids: string[]): Record<string, boolean> => Object.fromEntries(ids.map((id) => [id, true]));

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

/** One event by id (deep links, events not in the list). `null` if it doesn't exist; rejects on errors and after the timeout. */
export function fetchEvent(id: string): Promise<HyveEvent | null> {
  return withTimeout(api.events.get(id), EVENTS_TIMEOUT_MS);
}

/** An organizer and their events. `organizer` is `null` if it doesn't exist; rejects on errors and after the timeout. */
export async function fetchOrganizer(id: string): Promise<{ organizer: Organizer | null; events: HyveEvent[] }> {
  const [organizer, events] = await withTimeout(Promise.all([api.organizers.get(id), api.events.list({ organizerId: id })]), EVENTS_TIMEOUT_MS);
  return { organizer, events };
}

/**
 * One event: from the loaded list, or fetched by id (deep links). `event` is `undefined` while
 * loading and `null` if it doesn't exist; `error` when it couldn't be loaded, with `retry`.
 */
export function useEvent(id: string | undefined) {
  const cached = useApp((s) => s.events.find((e) => e.id === id));
  const [fetched, setFetched] = useState<{ id: string; attempt: number; event?: HyveEvent | null; error?: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (cached || !id) return;
    let active = true;
    fetchEvent(id).then(
      (event) => {
        if (active) setFetched({ id, attempt, event });
      },
      () => {
        if (active) setFetched({ id, attempt, error: true });
      },
    );
    return () => {
      active = false;
    };
  }, [cached, id, attempt]);

  const retry = () => setAttempt((a) => a + 1);
  if (cached) return { event: cached, error: false, retry };
  if (!id) return { event: null, error: false, retry };
  // A retry shows the spinner again until its answer arrives.
  if (fetched?.id !== id || fetched.attempt !== attempt) return { event: undefined, error: false, retry };
  return { event: fetched.event, error: !!fetched.error, retry };
}

/**
 * An organizer with their events. `organizer` is `undefined` while loading and `null` if missing;
 * `error` when it couldn't be loaded, with `retry`. Reloads when the event list changes; if such a
 * reload fails, what was already shown stays.
 */
export function useOrganizer(id: string | undefined) {
  const events = useApp((s) => s.events);
  const [result, setResult] = useState<{ id: string; organizer?: Organizer | null; events: HyveEvent[]; error?: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return;
    let active = true;
    fetchOrganizer(id).then(
      ({ organizer, events: list }) => {
        if (active) setResult({ id, organizer, events: list });
      },
      () => {
        if (active) setResult((prev) => (prev?.id === id && !prev.error ? prev : { id, events: [], error: true }));
      },
    );
    return () => {
      active = false;
    };
    // Reload when the event list changes, e.g. after creating an event.
  }, [id, events, attempt]);

  const hidden = useApp((s) => s.hidden);
  const visible = useMemo(() => (result ? result.events.filter((e) => !hidden[e.id]) : []), [result, hidden]);

  const retry = () => {
    setResult(null);
    setAttempt((a) => a + 1);
  };
  if (!id) return { organizer: null, events: [] as HyveEvent[], error: false, retry };
  if (result?.id !== id) return { organizer: undefined, events: [] as HyveEvent[], error: false, retry };
  if (result.error) return { organizer: undefined, events: [] as HyveEvent[], error: true, retry };
  return { organizer: result.organizer, events: visible, error: false, retry };
}

/**
 * Views, saves and claimed vouchers of the signed-in person's own events, by event id. Reloads when the
 * event list changes; undefined while loading, empty when it can't be loaded (the numbers are a
 * bonus, so a failure only hides them).
 */
export function useEventStats(enabled = true): Record<string, EventStats> | undefined {
  const events = useApp((s) => s.events);
  const profileId = useApp((s) => s.profile?.id);
  const [result, setResult] = useState<{ key: string; stats: Record<string, EventStats> } | null>(null);
  const key = enabled ? profileId ?? '' : '';

  useEffect(() => {
    if (!key) return;
    let active = true;
    withTimeout(api.events.stats(), EVENTS_TIMEOUT_MS)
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

/** Event pages already counted since the app started (each counts once per app start). */
const viewedThisStart = new Set<string>();

/**
 * Counts one view of an event page for the organizer's numbers ("Aufrufe"). Real events only, once
 * per app start; the backend skips the organizer's own views. Fire and forget.
 */
export function useCountView(event: Pick<HyveEvent, 'id' | 'createdBy'> | null | undefined) {
  const id = event && !isSample(event) ? event.id : undefined;
  // The funnel counts every event page (samples too), once per visit.
  const opened = !!event;
  useEffect(() => {
    if (opened) track('event_open');
  }, [opened]);
  useEffect(() => {
    if (!id || viewedThisStart.has(id)) return;
    viewedThisStart.add(id);
    void api.events.viewed(id);
  }, [id]);
}
