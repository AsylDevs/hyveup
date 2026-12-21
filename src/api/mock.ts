import AsyncStorage from '@react-native-async-storage/async-storage';

import { photoSource } from '@/api/photo';
import {
  ApiError,
  type Backend,
  type ClientError,
  type FunnelStep,
  type DealClaim,
  type EventDraft,
  type EventQuery,
  type HiddenList,
  type NewEventInput,
  type NewFeedMedia,
  type Profile,
  type ReportInput,
  type ReportStatus,
  type SignUpInput,
  type VerificationStatus,
} from '@/api/types';
import { eventImages, events as seedEvents, organizers as seedOrganizers, withoutDealCode, type FeedMedia, type HyveEvent, type Organizer } from '@/data/events';
import { applyFilters } from '@/lib/filters';
import { slug, toIsoDate } from '@/lib/format';
import { ageOn, MIN_AGE } from '@/lib/birthday';
import { ADMIN_ONLY, eventOrganizerId, NO_COMPANY_ACCOUNT, ORGANIZER_EXISTS, ORGANIZER_NAME_TAKEN, REOPEN_TAKEN } from '@/lib/admin';
import { FUNNEL_ORDER } from '@/lib/funnel';
import { berlinDay, berlinWeek, inWeek } from '@/lib/partners';
import { REPORT_LIMIT, REPORT_TARGET_GONE } from '@/lib/reports';
import { rebaseSamples, upcoming } from '@/lib/upcoming';
import { imageFromBase64 } from '@/lib/imageFile';
import { isoDay } from '@/lib/schedule';

/** "Bild übernehmen" in the demo: a 160 × 90 PNG in the brand purple. */
const DEMO_IMPORT_IMAGE =
  'iVBORw0KGgoAAAANSUhEUgAAAKAAAABaCAIAAACwpMoFAAAAoklEQVR42u3RMQ0AAAgEsReASvzPzPiAJqfgmq7R4WIBYAEWYAEWYAEWYMACLMACLMACLMCABViABViABViABRiwAAuwAAuwAAswYAEWYAEWYAEWYMACLMACLMACLMACDFiABViABViABRiwAAuwAAuwAAswYBcAC7AAC7AAC7AAAxZgARZgARZgAQYswAIswAIswAIswIAFWIAFWIAFWIB/tSS9PZMAdUEUAAAAAElFTkSuQmCC';

/**
 * Backend stand-in that runs on the device: sample events and organizers plus whatever people create,
 * saved in AsyncStorage (localStorage on the web). Any e-mail logs in; codes are any 6 digits.
 */

const STORAGE_KEY = 'hyveup-mock-backend';

type MockData = {
  session: Profile | null;
  /** Sign-ups waiting for their code, by e-mail (without the password). */
  pending: Record<string, Omit<SignUpInput, 'password'>>;
  /** Accounts created through sign-up, by e-mail. */
  accounts: Record<string, Profile>;
  /** Events created in the app, newest first. */
  events: HyveEvent[];
  /** Organizers of companies that signed up. */
  organizers: Organizer[];
  /** Liked event ids per account id. */
  likes: Record<string, string[]>;
  /** When each like was made, by "<account id> <event id>" (for the organizers' numbers of the last 7 days). */
  likedAt: Record<string, string>;
  /** Voucher claims per account id. */
  claims: Record<string, DealClaim[]>;
  /** Reports sent from the app (kept so the demo behaves like the database). */
  reports: MockReport[];
  /** Hidden events and blocked organizers per account id. */
  hidden: Record<string, HiddenList>;
  /** Logos companies set, by organizer id (a `data:` URI; null when removed). */
  logos: Record<string, string | null>;
  /** Views of event pages: per event id, the time stamps (like the database's per-day counts). */
  views: Record<string, string[]>;
  /** Verification set in "Verwaltung", by organizer id (companies that signed up start pending). */
  verification: Record<string, VerificationStatus>;
  /** Organizers without an account that the team added ("Verwaltung" → "Veranstalter"), newest first, with when. */
  teamOrganizers: (Organizer & { createdAt: string })[];
  /** Sample events the team removed in "Verwaltung" (the samples themselves are not saved). */
  removedSamples: string[];
};

/** A report as the mock keeps it (id, status and updatedAt are missing in reports saved before "Verwaltung"). */
type MockReport = ReportInput & {
  reporterId: string;
  createdAt: string;
  rid?: string;
  /** The event's title when the team removed it. */
  targetName?: string;
  /** The reporter's name and e-mail address when they reported (the demo user's address changes with each login). */
  reporterName?: string;
  reporterEmail?: string;
  status?: ReportStatus;
  updatedAt?: string;
};

/**
 * The team in the demo: signing in with one of these addresses opens "Verwaltung" in Profil. On
 * Supabase the table `admins` decides.
 */
/** `team2@hyveup.de` is a second team member (to try what the team shares, like its organizers' events). */
export const MOCK_ADMIN_EMAILS = ['team@hyveup.de', 'team2@hyveup.de'];
const asAdmin = (profile: Profile): Profile =>
  MOCK_ADMIN_EMAILS.includes(profile.email.trim().toLowerCase()) ? { ...profile, admin: true } : profile;

const WEEK_MS = 7 * 24 * 3600 * 1000;
/** A time stamp from the last 7 days (an unknown one, e.g. a like saved before stamps existed, is not). */
const withinWeek = (iso: string | undefined) => !!iso && Date.now() - Date.parse(iso) < WEEK_MS;

const empty = (): MockData => ({ session: null, pending: {}, accounts: {}, events: [], organizers: [], likes: {}, likedAt: {}, claims: {}, reports: [], hidden: {}, logos: {}, views: {}, verification: {}, teamOrganizers: [], removedSamples: [] });

/** The demo accounts' pictures that ship with the app. */
const DEMO_PHOTOS: Record<string, string> = { 'demo-emma': 'bundled:avatar-emma', 'demo-n-club': 'bundled:club-n' };

/** Accounts saved before profile pictures existed get their demo picture. */
function withDemoPhoto(profile: Profile): Profile {
  return profile.photo === undefined && DEMO_PHOTOS[profile.id] ? { ...profile, photo: DEMO_PHOTOS[profile.id] } : profile;
}

const demoUser = (email: string): Profile => ({
  id: 'demo-emma',
  firstName: 'Emma',
  lastName: 'Schneider',
  username: 'emma99',
  bio: 'Love to meet new people!',
  city: 'München',
  email,
  type: 'user',
  photo: DEMO_PHOTOS['demo-emma'],
});

/** The demo team account (`MOCK_ADMIN_EMAILS`), apart from Emma so its reports and saves are its own. */
const demoTeam = (email: string): Profile => ({
  id: email === MOCK_ADMIN_EMAILS[0] ? 'demo-team' : `demo-team-${MOCK_ADMIN_EMAILS.indexOf(email) + 1}`,
  firstName: 'hyve up',
  lastName: 'Team',
  username: 'hyveup',
  bio: '',
  city: 'München',
  email,
  type: 'user',
});

const organizerAccount = (org: Organizer): Profile => ({
  id: `demo-${org.id}`,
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
  photo: DEMO_PHOTOS[`demo-${org.id}`] ?? null,
});

const CODE = /^\d{6}$/;
const normalizeEmail = (email: string) => email.trim().toLowerCase();
const randomId = () => Math.random().toString(36).slice(2, 8);

/**
 * Bundled images are stored as numeric asset ids, which change between builds, and blob: URLs die
 * with the page. Both are replaced with the default photo when saved events are loaded.
 */
function restoreImage(image: HyveEvent['images'][number]): HyveEvent['images'][number] {
  if (image && typeof image === 'object' && !Array.isArray(image) && typeof image.uri === 'string' && !image.uri.startsWith('blob:')) {
    return image;
  }
  return eventImages.workshop;
}

/** A saved feed item, or undefined when it can't come back (a bundled id or a dead blob: URL). */
function restoreFeed(feed: HyveEvent['feed']): HyveEvent['feed'] {
  if (!feed) return undefined;
  if (feed.kind === 'video') return feed.uri.startsWith('blob:') ? undefined : feed;
  const source = restoreImage(feed.source);
  return source === eventImages.workshop ? undefined : { kind: 'image', source };
}

function restoreEvent(event: HyveEvent): HyveEvent {
  const known = seedOrganizers.find((o) => o.id === event.organizer.id);
  const { feed: savedFeed, ...rest } = event;
  const feed = restoreFeed(savedFeed);
  return {
    ...rest,
    organizer: { ...event.organizer, logo: known?.logo },
    images: event.images.length ? event.images.map(restoreImage) : [eventImages.workshop],
    ...(feed ? { feed } : {}),
  };
}

/** The feed item as the event shows it; the mock keeps the picked file on the device. */
function feedOf(input: NewFeedMedia): FeedMedia {
  return input.kind === 'image' ? { kind: 'image', source: { uri: input.uri } } : { kind: 'video', uri: input.uri };
}

function inBounds(event: HyveEvent, bounds: NonNullable<EventQuery['bounds']>) {
  const { latitude, longitude } = event.coordinate;
  return latitude <= bounds.north && latitude >= bounds.south && longitude <= bounds.east && longitude >= bounds.west;
}

/** Error reports the mock received (newest last, at most 20). */
export const mockErrors: ClientError[] = [];

/** Funnel steps the mock counted (in memory, like the error reports; at most 500). */
export const mockSteps: { step: FunnelStep; visit: string; platform: ClientError['platform']; at: number }[] = [];

export function createMockBackend(): Backend {
  let cache: MockData | null = null;
  let resetEmail: string | null = null;

  async function load(): Promise<MockData> {
    if (cache) return cache;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const saved = raw ? (JSON.parse(raw) as Partial<MockData>) : {};
      cache = {
        ...empty(),
        ...saved,
        session: saved.session ? withDemoPhoto(saved.session) : null,
        events: (saved.events ?? []).map(restoreEvent),
      };
    } catch {
      cache = empty();
    }
    return cache;
  }

  async function save(data: MockData) {
    cache = data;
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage full or unavailable: keep working in memory.
    }
  }

  async function requireSession() {
    const data = await load();
    if (!data.session) throw new ApiError('Bitte melde dich zuerst an.', 'not_signed_in');
    return { data, profile: data.session };
  }

  async function requireAdmin() {
    const { data, profile } = await requireSession();
    if (!profile.admin) throw new ApiError(ADMIN_ONLY, 'not_allowed');
    return data;
  }

  const statusOf = (data: MockData, organizerId: string): VerificationStatus =>
    data.verification[organizerId] ?? (data.organizers.find((o) => o.id === organizerId)?.verified ? 'verified' : 'pending');

  const allOrganizers = (data: MockData): Organizer[] => [
    ...seedOrganizers,
    ...data.organizers,
    // Saved before the flag existed: every team organizer is team-managed.
    ...data.teamOrganizers.map(({ createdAt: _at, ...o }) => ({ ...o, teamManaged: true })),
  ];
  // The sample events always lie in the coming days (their January 2025 dates come from the design).
  const allEvents = (data: MockData) => {
    const removed = new Set(data.removedSamples);
    return [...data.events, ...rebaseSamples(seedEvents).filter((e) => !removed.has(e.id))];
  };

  /**
   * An event the signed-in person may change: one they created, or (for the team) one of the
   * team's organizers. Otherwise a German error.
   */
  function ownEvent(data: MockData, profile: Profile, id: string): HyveEvent {
    const event = data.events.find((e) => e.id === id);
    if (!event) {
      if (seedEvents.some((e) => e.id === id)) throw new ApiError('Nur wer das Event erstellt hat, kann es ändern.', 'not_allowed');
      throw new ApiError('Dieses Event gibt es nicht mehr.', 'not_allowed');
    }
    // Events saved before `createdBy` existed belong to whoever hosts them.
    const owner = event.createdBy ?? (event.organizer.id === `user:${profile.id}` || event.organizer.id === profile.organizerId ? profile.id : null);
    const team = !!profile.admin && data.teamOrganizers.some((o) => o.id === event.organizer.id);
    if (owner !== profile.id && !team) throw new ApiError('Nur wer das Event erstellt hat, kann es ändern.', 'not_allowed');
    return event;
  }

  const withoutEvent = (claims: MockData['claims'], id: string) =>
    Object.fromEntries(Object.entries(claims).map(([account, list]) => [account, list.filter((c) => c.eventId !== id)]));

  /** An organizer with the logo its company set, if any. */
  function withLogo(data: MockData, organizer: Organizer): Organizer {
    if (!(organizer.id in data.logos)) return organizer;
    return { ...organizer, logo: photoSource(data.logos[organizer.id]) };
  }

  /**
   * An event as the database would return it: with its organizer's current logo, the saves of
   * everyone on this device in `likes` (like `likes_count`), and a deal's code only for the event's
   * creator and people who claimed it.
   */
  function withVisibleCode(data: MockData, saved: HyveEvent): HyveEvent {
    const likes = saved.likes + Object.values(data.likes).filter((ids) => ids.includes(saved.id)).length;
    const teamManaged = data.teamOrganizers.some((o) => o.id === saved.organizer.id);
    const organizer = withLogo(data, teamManaged ? { ...saved.organizer, teamManaged: true } : saved.organizer);
    const event = { ...saved, likes, organizer };
    if (!event.deal?.code) return event;
    const profile = data.session;
    const owns =
      !!profile &&
      (event.createdBy === profile.id ||
        event.organizer.id === `user:${profile.id}` ||
        (!!profile.organizerId && event.organizer.id === profile.organizerId) ||
        (!!profile.admin && teamManaged));
    const claimed = !!profile && (data.claims[profile.id] ?? []).some((c) => c.eventId === event.id);
    return owns || claimed ? event : withoutDealCode(event);
  }

  return {
    kind: 'mock',

    auth: {
      async currentProfile() {
        return (await load()).session;
      },

      async signIn(email, password) {
        const address = normalizeEmail(email);
        if (!address.includes('@') || password.length < 4) {
          throw new ApiError('E-Mail oder Passwort ist falsch.', 'invalid_credentials');
        }
        const data = await load();
        if (data.pending[address]) throw new ApiError('Bitte bestätige zuerst deine E-Mail-Adresse mit dem Code.', 'email_not_confirmed');
        const org = seedOrganizers.find((o) => o.email?.toLowerCase() === address);
        const profile = asAdmin(data.accounts[address] ?? (org ? organizerAccount(org) : MOCK_ADMIN_EMAILS.includes(address) ? demoTeam(address) : demoUser(email.trim())));
        await save({ ...data, session: profile });
        return profile;
      },

      async signInWithProvider() {
        const data = await load();
        const profile = demoUser('emma.schneider@gmail.com');
        await save({ ...data, session: profile });
        return profile;
      },

      async signUp(input) {
        const address = normalizeEmail(input.email);
        const data = await load();
        if (data.accounts[address] || seedOrganizers.some((o) => o.email?.toLowerCase() === address)) {
          throw new ApiError('Diese E-Mail-Adresse ist schon registriert.', 'email_taken');
        }
        // Like the database (migration 20261221010000_minimum_age): nobody under 16.
        const born = input.birthday ? toIsoDate(input.birthday) : null;
        const age = born ? ageOn(born, new Date()) : null;
        if (age !== null && age >= 0 && age < MIN_AGE) {
          throw new ApiError(`Das hat nicht geklappt. Bitte prüf deinen Geburtstag: hyve up ist erst ab ${MIN_AGE} Jahren.`, 'not_allowed');
        }
        const { password: _password, ...details } = input;
        await save({ ...data, pending: { ...data.pending, [address]: { ...details, email: address } } });
      },

      async resendSignUpCode() {
        // Nothing to send in the mock.
      },

      async verifySignUp(email, code) {
        const address = normalizeEmail(email);
        const data = await load();
        const { [address]: input, ...pending } = data.pending;
        if (!CODE.test(code) || !input) throw new ApiError('Der Code ist ungültig oder abgelaufen.', 'invalid_code');
        const company = input.type === 'company';
        const organizer: Organizer | null = company
          ? {
              id: `org-${slug(input.orgName ?? 'unternehmen') || 'unternehmen'}-${randomId()}`,
              name: input.orgName?.trim() || 'Mein Unternehmen',
              phone: input.phone,
              email: address,
              address: input.address,
              verified: false,
            }
          : null;
        const profile: Profile = asAdmin({
          id: `u-${randomId()}`,
          firstName: (company ? organizer?.name : input.firstName?.trim()) || 'Hyver',
          lastName: company ? '' : input.lastName?.trim() ?? '',
          username: input.username?.trim() || address.split('@')[0],
          bio: '',
          city: input.city ?? 'München',
          email: address,
          type: input.type,
          ...(organizer ? { orgName: organizer.name, phone: input.phone, address: input.address, organizerId: organizer.id } : null),
        });
        await save({
          ...data,
          pending,
          session: profile,
          accounts: { ...data.accounts, [address]: profile },
          organizers: organizer ? [...data.organizers, organizer] : data.organizers,
        });
        return profile;
      },

      async requestPasswordReset(email) {
        resetEmail = normalizeEmail(email);
      },

      async verifyPasswordReset(email, code) {
        if (!CODE.test(code) || resetEmail !== normalizeEmail(email)) {
          throw new ApiError('Der Code ist ungültig oder abgelaufen.', 'invalid_code');
        }
      },

      async setNewPassword() {
        resetEmail = null;
      },

      async updateProfile(patch) {
        const { data, profile } = await requireSession();
        const next: Profile = { ...profile, ...patch };
        const organizers = data.organizers.map((o) =>
          o.id === next.organizerId
            ? { ...o, name: next.orgName ?? o.name, phone: next.phone, address: next.address, email: next.email || o.email }
            : o,
        );
        const accounts = { ...data.accounts };
        if (accounts[profile.email]) {
          delete accounts[profile.email];
          accounts[normalizeEmail(next.email)] = next;
        }
        await save({ ...data, session: next, accounts, organizers });
        return next;
      },

      async setPhoto(photo) {
        const { data, profile } = await requireSession();
        // A data: URI survives reloads (a picked file's blob: URL doesn't); the picture is small.
        const value = photo ? `data:image/jpeg;base64,${photo.data}` : null;
        const next: Profile = { ...profile, photo: value };
        const accounts = { ...data.accounts };
        if (accounts[normalizeEmail(profile.email)]) accounts[normalizeEmail(profile.email)] = next;
        const logos = profile.type === 'company' && profile.organizerId ? { ...data.logos, [profile.organizerId]: value } : data.logos;
        await save({ ...data, session: next, accounts, logos });
        return next;
      },

      async signOut() {
        const data = await load();
        await save({ ...data, session: null });
      },

      async deleteAccount() {
        const { data, profile } = await requireSession();
        const hostIds = new Set([`user:${profile.id}`, ...(profile.organizerId ? [profile.organizerId] : [])]);
        const accounts = { ...data.accounts };
        delete accounts[normalizeEmail(profile.email)];
        const { [profile.id]: _likes, ...likes } = data.likes;
        const { [profile.id]: _claims, ...claims } = data.claims;
        const { [profile.id]: _hidden, ...hidden } = data.hidden;
        // Events entered for organizers without an account go to another team member, like on the
        // server; on the device the other demo team login is always there to take them.
        const team = new Set(data.teamOrganizers.map((o) => o.id));
        const successor = demoTeam(MOCK_ADMIN_EMAILS.find((e) => e !== normalizeEmail(profile.email)) ?? MOCK_ADMIN_EMAILS[0]).id;
        await save({
          ...data,
          session: null,
          accounts,
          likes,
          claims,
          hidden,
          // Sample organizers (Club N!) stay: they are part of the demo data.
          organizers: data.organizers.filter((o) => o.id !== profile.organizerId),
          logos: Object.fromEntries(Object.entries(data.logos).filter(([id]) => id !== profile.organizerId)),
          events: data.events
            .filter((e) => !hostIds.has(e.organizer.id))
            .map((e) => (e.createdBy === profile.id && team.has(e.organizer.id) ? { ...e, createdBy: successor } : e)),
        });
      },
    },

    events: {
      async list(query = {}) {
        const data = await load();
        let list = allEvents(data);
        // Events that are over leave the map and feed; an organizer's own list keeps them.
        if (query.organizerId) list = list.filter((e) => e.organizer.id === query.organizerId);
        else list = upcoming(list);
        if (query.filters) list = applyFilters(list, query.filters);
        if (query.bounds) list = list.filter((e) => inBounds(e, query.bounds!));
        return list.map((e) => withVisibleCode(data, e));
      },

      async get(id) {
        const data = await load();
        const event = allEvents(data).find((e) => e.id === id);
        return event ? withVisibleCode(data, event) : null;
      },

      async create(input: NewEventInput) {
        const { data, profile } = await requireSession();
        // The mock keeps the photo on the device (its local URI) instead of uploading it.
        const { coverUri, coverData: _coverData, feed, copyMediaFrom, organizerId: _organizer, ...fields } = input;
        // A copy of an own event takes its cover and feed item unless new ones were picked.
        const source = copyMediaFrom ? ownEvent(data, profile, copyMediaFrom) : undefined;
        const hostId = eventOrganizerId(input, profile.organizerId, source);
        const team = data.teamOrganizers.find((o) => o.id === hostId);
        // Like the database: only the team publishes under its organizers, and nobody under others'.
        if (hostId && hostId !== profile.organizerId && (!team || !profile.admin)) throw new ApiError(ADMIN_ONLY, 'not_allowed');
        const companyOrganizer = allOrganizers(data).find((o) => o.id === hostId);
        const organizer: Organizer = companyOrganizer ?? { id: `user:${profile.id}`, name: profile.firstName || 'Hyver' };
        const copiedFeed = source && feed === undefined ? source.feed : undefined;
        const event: HyveEvent = {
          ...fields,
          // Random part: a copy has the same title and may be saved in the same millisecond.
          id: `${slug(input.title) || 'event'}-${Date.now().toString(36)}${randomId().slice(0, 3)}`,
          organizer,
          images: [coverUri ? { uri: coverUri } : (source?.images[0] ?? eventImages.workshop)],
          ...(feed ? { feed: feedOf(feed) } : copiedFeed ? { feed: copiedFeed } : {}),
          likes: 0,
          createdBy: profile.id,
        };
        await save({ ...data, events: [event, ...data.events] });
        return event;
      },

      async update(id, input) {
        const { data, profile } = await requireSession();
        const current = ownEvent(data, profile, id);
        const { coverUri, coverData: _coverData, feed, copyMediaFrom: _copy, organizerId: _organizer, ...fields } = input;
        const { feed: currentFeed, ...rest } = current;
        const nextFeed = feed === undefined ? currentFeed : feed ? feedOf(feed) : undefined;
        const event: HyveEvent = {
          ...rest,
          ...fields,
          deal: fields.deal,
          images: coverUri ? [{ uri: coverUri }, ...current.images.slice(1)] : current.images,
          ...(nextFeed ? { feed: nextFeed } : {}),
        };
        // Without a deal, the vouchers claimed for it go too (like the database's cascade).
        const claims = event.deal ? data.claims : withoutEvent(data.claims, id);
        await save({ ...data, claims, events: data.events.map((e) => (e.id === id ? event : e)) });
        return event;
      },

      async remove(id) {
        const { data, profile } = await requireSession();
        ownEvent(data, profile, id);
        await save({
          ...data,
          events: data.events.filter((e) => e.id !== id),
          claims: withoutEvent(data.claims, id),
          likes: Object.fromEntries(Object.entries(data.likes).map(([account, ids]) => [account, ids.filter((x) => x !== id)])),
        });
      },

      async stats() {
        const data = await load();
        const profile = data.session;
        if (!profile) return [];
        const hosts = new Set([`user:${profile.id}`, ...(profile.organizerId ? [profile.organizerId] : [])]);
        return allEvents(data)
          .filter((e) => e.createdBy === profile.id || hosts.has(e.organizer.id))
          .map((e) => {
            const savers = Object.entries(data.likes).filter(([, ids]) => ids.includes(e.id));
            const claims = Object.values(data.claims).flatMap((list) => list.filter((c) => c.eventId === e.id));
            return {
              eventId: e.id,
              // The sample count plus everyone who saved it on this device.
              saves: e.likes + savers.length,
              vouchers: claims.length,
              // The last 7 days count real saves and claims only (like the database).
              savesWeek: savers.filter(([account]) => withinWeek(data.likedAt[`${account} ${e.id}`])).length,
              vouchersWeek: claims.filter((c) => withinWeek(c.claimedAt)).length,
              views: (data.views[e.id] ?? []).length,
              viewsWeek: (data.views[e.id] ?? []).filter(withinWeek).length,
            };
          });
      },

      async viewed(id) {
        try {
          const data = await load();
          const event = allEvents(data).find((e) => e.id === id);
          if (!event) return;
          const profile = data.session;
          // The organizer's own views don't count (like the database).
          if (profile && (event.createdBy === profile.id || event.organizer.id === `user:${profile.id}` || event.organizer.id === profile.organizerId)) return;
          const list = [...(data.views[id] ?? []), new Date().toISOString()].slice(-5000);
          await save({ ...data, views: { ...data.views, [id]: list } });
        } catch {
          // Counting is best effort.
        }
      },
    },

    organizers: {
      async get(id) {
        const data = await load();
        const known = allOrganizers(data).find((o) => o.id === id);
        if (known) return withLogo(data, known);
        if (id.startsWith('user:')) {
          const accountId = id.slice('user:'.length);
          const account = [...Object.values(data.accounts), ...(data.session ? [data.session] : [])].find((a) => a.id === accountId);
          if (account) return { id, name: account.firstName };
        }
        const hosted = allEvents(data).find((e) => e.organizer.id === id)?.organizer;
        return hosted ? withLogo(data, hosted) : null;
      },
    },

    likes: {
      async list() {
        const data = await load();
        return data.session ? data.likes[data.session.id] ?? [] : [];
      },

      async set(eventId, liked) {
        const { data, profile } = await requireSession();
        const current = new Set(data.likes[profile.id] ?? []);
        const wasLiked = current.has(eventId);
        if (liked) current.add(eventId);
        else current.delete(eventId);
        const key = `${profile.id} ${eventId}`;
        const { [key]: _when, ...likedAt } = data.likedAt;
        if (liked) likedAt[key] = (wasLiked && data.likedAt[key]) || new Date().toISOString();
        await save({ ...data, likes: { ...data.likes, [profile.id]: [...current] }, likedAt });
      },
    },

    deals: {
      async claim(eventId) {
        const { data, profile } = await requireSession();
        const existing = (data.claims[profile.id] ?? []).find((c) => c.eventId === eventId);
        if (existing) return existing;
        const event = allEvents(data).find((e) => e.id === eventId);
        if (!event?.deal) throw new ApiError('Für dieses Event gibt es keinen Deal.', 'not_allowed');
        const claim: DealClaim = { eventId, code: event.deal.code ?? '', claimedAt: new Date().toISOString() };
        await save({ ...data, claims: { ...data.claims, [profile.id]: [...(data.claims[profile.id] ?? []), claim] } });
        return claim;
      },

      async claims() {
        const data = await load();
        return data.session ? data.claims[data.session.id] ?? [] : [];
      },
    },

    reports: {
      async send(input) {
        const { data, profile } = await requireSession();
        const known =
          input.target === 'event'
            ? allEvents(data).some((e) => e.id === input.id)
            : allOrganizers(data).some((o) => o.id === input.id) || allEvents(data).some((e) => e.organizer.id === input.id);
        if (!known) throw new ApiError(REPORT_TARGET_GONE, 'not_allowed');
        const details = input.details?.trim().slice(0, 1000) || undefined;
        // Reporting the same thing again while it is open replaces that report (like the database).
        const others = data.reports.filter(
          (r) => !(r.reporterId === profile.id && r.target === input.target && r.id === input.id && (r.status ?? 'open') === 'open'),
        );
        const today = others.filter((r) => r.reporterId === profile.id && Date.now() - Date.parse(r.createdAt) < 24 * 3600 * 1000);
        if (others.length === data.reports.length && today.length >= 20) throw new ApiError(REPORT_LIMIT, 'not_allowed');
        await save({
          ...data,
          reports: [
            ...others,
            {
              ...input,
              details,
              reporterId: profile.id,
              reporterName: [profile.firstName, profile.lastName].filter(Boolean).join(' ') || undefined,
              reporterEmail: profile.email || undefined,
              createdAt: new Date().toISOString(),
              rid: `r-${randomId()}`,
              status: 'open',
            },
          ],
        });
      },
    },

    hidden: {
      async list() {
        const data = await load();
        const saved = data.session ? data.hidden[data.session.id] : undefined;
        return { events: saved?.events ?? [], organizers: saved?.organizers ?? [] };
      },

      async set(target, id, hidden) {
        const { data, profile } = await requireSession();
        const saved = data.hidden[profile.id] ?? { events: [], organizers: [] };
        const key = target === 'event' ? 'events' : 'organizers';
        const ids = new Set(saved[key]);
        if (hidden) ids.add(id);
        else ids.delete(id);
        await save({ ...data, hidden: { ...data.hidden, [profile.id]: { ...saved, [key]: [...ids] } } });
      },
    },

    admin: {
      async numbers() {
        const data = await requireAdmin();
        const accounts = Object.values(data.accounts);
        const people = accounts.filter((a) => a.type === 'user');
        const today = new Date().toISOString().slice(0, 10);
        const claims = Object.values(data.claims).flat();
        const companies = data.organizers.map((o) => statusOf(data, o.id));
        return {
          people: people.length,
          // The mock doesn't know when an account was made; sign-ups on this device are recent.
          peopleWeek: people.length,
          companies: accounts.filter((a) => a.type === 'company').length,
          companiesPending: companies.filter((c) => c === 'pending').length,
          eventsUpcoming: data.events.filter((e) => e.date >= today).length,
          savesWeek: Object.values(data.likedAt).filter(withinWeek).length,
          vouchersWeek: claims.filter((c) => withinWeek(c.claimedAt)).length,
          viewsWeek: Object.values(data.views).flat().filter(withinWeek).length,
          waitlist: 0,
          reportsOpen: data.reports.filter((r) => (r.status ?? 'open') === 'open').length,
          errorsDay: mockErrors.length,
        };
      },

      async companies() {
        const data = await requireAdmin();
        const today = new Date().toISOString().slice(0, 10);
        const accounts = Object.values(data.accounts);
        const list = data.organizers.map((o, index) => {
          const own = data.events.filter((e) => e.organizer.id === o.id);
          const account = accounts.find((a) => a.organizerId === o.id);
          return {
            index,
            company: {
              organizerId: o.id,
              name: o.name,
              email: o.email ?? account?.email,
              phone: o.phone,
              address: o.address,
              status: statusOf(data, o.id),
              // Organizers are added in sign-up order; the mock has no time stamp for them.
              createdAt: new Date(Date.now() - (data.organizers.length - index) * 1000).toISOString(),
              events: own.length,
              upcomingEvents: own.filter((e) => e.date >= today).length,
            },
          };
        });
        list.sort((a, b) => Number(b.company.status === 'pending') - Number(a.company.status === 'pending') || b.index - a.index);
        return list.map((entry) => entry.company);
      },

      async setVerification(organizerId, status) {
        const data = await requireAdmin();
        if (!data.organizers.some((o) => o.id === organizerId)) throw new ApiError('Dieses Unternehmen gibt es nicht mehr.', 'not_allowed');
        await save({
          ...data,
          verification: { ...data.verification, [organizerId]: status },
          organizers: data.organizers.map((o) => (o.id === organizerId ? { ...o, verified: status === 'verified' } : o)),
        });
      },

      async reports(open) {
        let data = await requireAdmin();
        // Reports saved before "Verwaltung" get an id once.
        if (data.reports.some((r) => !r.rid)) {
          data = { ...data, reports: data.reports.map((r) => (r.rid ? r : { ...r, rid: `r-${randomId()}` })) };
          await save(data);
        }
        const list = data.reports
          .filter((r) => ((r.status ?? 'open') === 'open') === open)
          .map((r) => {
            const name =
              r.target === 'event'
                ? allEvents(data).find((e) => e.id === r.id)?.title
                : (allOrganizers(data).find((o) => o.id === r.id) ?? allEvents(data).find((e) => e.organizer.id === r.id)?.organizer)?.name;
            return {
              id: r.rid ?? '',
              target: r.target,
              targetId: r.id,
              targetName: name ?? r.targetName ?? '(gelöscht)',
              targetGone: !name,
              reason: r.reason,
              details: r.details,
              status: r.status ?? 'open',
              reporterName: r.reporterName,
              reporterEmail: r.reporterEmail,
              createdAt: r.createdAt,
              updatedAt: r.updatedAt ?? r.createdAt,
            };
          });
        return open
          ? list.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          : list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 50);
      },

      async setReportStatus(id, status) {
        const data = await requireAdmin();
        const report = data.reports.find((r) => r.rid === id);
        if (!report) throw new ApiError('Diese Meldung gibt es nicht mehr.', 'not_allowed');
        if (
          status === 'open' &&
          data.reports.some(
            (r) => r !== report && r.reporterId === report.reporterId && r.target === report.target && r.id === report.id && (r.status ?? 'open') === 'open',
          )
        ) {
          throw new ApiError(REOPEN_TAKEN, 'not_allowed');
        }
        await save({ ...data, reports: data.reports.map((r) => (r === report ? { ...r, status, updatedAt: new Date().toISOString() } : r)) });
      },

      async removeEvent(eventId) {
        const data = await requireAdmin();
        const event = allEvents(data).find((e) => e.id === eventId);
        if (!event) throw new ApiError('Das gibt es nicht mehr. Bitte lade die Liste neu.', 'not_allowed');
        const now = new Date().toISOString();
        const sample = !data.events.some((e) => e.id === eventId);
        await save({
          ...data,
          events: data.events.filter((e) => e.id !== eventId),
          removedSamples: sample ? [...data.removedSamples, eventId] : data.removedSamples,
          claims: withoutEvent(data.claims, eventId),
          likes: Object.fromEntries(Object.entries(data.likes).map(([account, ids]) => [account, ids.filter((x) => x !== eventId)])),
          reports: data.reports.map((r) =>
            r.target === 'event' && r.id === eventId
              ? { ...r, targetName: event.title, ...((r.status ?? 'open') === 'open' ? { status: 'resolved' as const, updatedAt: now } : {}) }
              : r,
          ),
        });
      },

      async partnerNumbers(weeksBack) {
        const data = await requireAdmin();
        if (!Number.isInteger(weeksBack) || weeksBack < 0 || weeksBack > 52) throw new ApiError('Diese Woche gibt es nicht.', 'not_allowed');
        const week = berlinWeek(weeksBack);
        const prev = berlinWeek(weeksBack + 1);
        const accounts = Object.values(data.accounts);
        return data.organizers
          .filter((o) => statusOf(data, o.id) !== 'rejected')
          .map((o) => {
            const own = allEvents(data).filter((e) => e.organizer.id === o.id);
            const ids = new Set(own.map((e) => e.id));
            const saves = Object.entries(data.likedAt).filter(([key]) => ids.has(key.split(' ')[1])).map(([, at]) => at);
            const claims = Object.values(data.claims).flat().filter((c) => ids.has(c.eventId));
            const views = own.flatMap((e) => data.views[e.id] ?? []);
            const account = accounts.find((a) => a.organizerId === o.id);
            return {
              organizerId: o.id,
              name: o.name,
              email: o.email ?? account?.email,
              phone: o.phone,
              status: statusOf(data, o.id),
              weekFrom: week.from,
              weekTo: week.to,
              eventsWeek: own.filter((e) => inWeek(e.date, week)).length,
              viewsWeek: views.filter((at) => inWeek(at, week)).length,
              savesWeek: saves.filter((at) => inWeek(at, week)).length,
              vouchersWeek: claims.filter((c) => inWeek(c.claimedAt, week)).length,
              savesPrevWeek: saves.filter((at) => inWeek(at, prev)).length,
              vouchersPrevWeek: claims.filter((c) => inWeek(c.claimedAt, prev)).length,
              savesTotal: own.reduce((sum, e) => sum + e.likes, 0) + saves.length,
              vouchersTotal: claims.length,
            };
          })
          .sort((a, b) => Number(b.status === 'verified') - Number(a.status === 'verified') || a.name.localeCompare(b.name, 'de'));
      },

      async teamOrganizers() {
        const data = await requireAdmin();
        const today = berlinDay(Date.now());
        const companies = Object.values(data.accounts).filter((a) => a.type === 'company' && a.organizerId);
        return data.teamOrganizers.map(({ createdAt, ...o }) => {
          const own = data.events.filter((e) => e.organizer.id === o.id);
          // Mock accounts only exist once their code was entered, so they count as confirmed.
          const match = o.email ? companies.find((a) => normalizeEmail(a.email) === o.email) : undefined;
          const matchOrganizer = match && data.organizers.find((c) => c.id === match.organizerId);
          return {
            ...(match && matchOrganizer
              ? { account: { organizerId: matchOrganizer.id, name: matchOrganizer.name, email: normalizeEmail(match.email) } }
              : {}),
            organizerId: o.id,
            name: o.name,
            email: o.email,
            phone: o.phone,
            address: o.address,
            logo: data.logos[o.id] ?? null,
            createdAt,
            events: own.length,
            upcomingEvents: own.filter((e) => e.date >= today).length,
          };
        });
      },

      async createOrganizer(input) {
        const data = await requireAdmin();
        const name = input.name.trim();
        if (!name || name.length > 120) throw new ApiError('Bitte gib den Namen des Veranstalters ein.', 'unknown');
        if (data.teamOrganizers.some((o) => o.name.toLowerCase() === name.toLowerCase())) throw new ApiError(ORGANIZER_EXISTS, 'not_allowed');
        const organizer = {
          id: `team-${slug(name) || 'veranstalter'}-${randomId()}`,
          name,
          ...(input.email?.trim() ? { email: input.email.trim().toLowerCase() } : {}),
          ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
          ...(input.address?.trim() ? { address: input.address.trim() } : {}),
          verified: true,
          teamManaged: true,
          createdAt: new Date().toISOString(),
        };
        await save({ ...data, teamOrganizers: [organizer, ...data.teamOrganizers] });
        return organizer.id;
      },

      async updateOrganizer(organizerId, input) {
        const data = await requireAdmin();
        const current = data.teamOrganizers.find((o) => o.id === organizerId);
        // Like the database: only the team's own organizers (samples and companies stay closed).
        if (!current) throw new ApiError(ADMIN_ONLY, 'not_allowed');
        const name = input.name.trim();
        if (!name || name.length > 120) throw new ApiError('Bitte gib den Namen des Veranstalters ein.', 'unknown');
        if (data.teamOrganizers.some((o) => o.id !== organizerId && o.name.toLowerCase() === name.toLowerCase())) {
          throw new ApiError(ORGANIZER_NAME_TAKEN, 'not_allowed');
        }
        const { email: _e, phone: _p, address: _a, ...kept } = current;
        const next = {
          ...kept,
          name,
          ...(input.email?.trim() ? { email: input.email.trim().toLowerCase() } : {}),
          ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
          ...(input.address?.trim() ? { address: input.address.trim() } : {}),
        };
        const { createdAt: _at, ...organizer } = next;
        await save({
          ...data,
          teamOrganizers: data.teamOrganizers.map((o) => (o.id === organizerId ? next : o)),
          // Events keep a copy of their organizer here; the database joins the current one.
          events: data.events.map((e) => (e.organizer.id === organizerId ? { ...e, organizer: { ...organizer, ...(e.organizer.logo ? { logo: e.organizer.logo } : {}) } } : e)),
        });
      },

      async setOrganizerLogo(organizerId, photo) {
        const data = await requireAdmin();
        // Like the database: only the team's own organizers.
        if (!data.teamOrganizers.some((o) => o.id === organizerId)) throw new ApiError(ADMIN_ONLY, 'not_allowed');
        const value = photo ? `data:image/jpeg;base64,${photo.data}` : null;
        await save({ ...data, logos: { ...data.logos, [organizerId]: value } });
        return value;
      },

      async importEvent(link) {
        await requireAdmin();
        const text = link.trim();
        if (!text) throw new ApiError('Bitte füge den Link zur Event-Seite ein.', 'unknown');
        if (!/^(https?:\/\/)?[^\s/]+\.[^\s/]+/i.test(text)) throw new ApiError('Das ist kein gültiger Link.', 'unknown');
        // The demo can't open web pages: every link gives the same example, a week from today. A
        // link with "programm" stands for a venue's calendar page with three upcoming events.
        const day = new Date();
        day.setDate(day.getDate() + 7);
        const draft: EventDraft = {
          title: 'Winterjazz im Keller',
          description: 'Live-Jazz mit der Hausband, danach offene Jam-Session.',
          date: isoDay(day),
          start: '20:00',
          end: '23:00',
          venue: 'Club N!',
          address: 'Leopoldstraße 82, 80802 München',
          prices: [{ label: 'Abendkasse', amount: 8 }],
          website: /^https?:\/\//i.test(text) ? text : `https://${text}`,
          category: 'musik',
          cancelled: false,
          partial: false,
          image: 'https://example.org/winterjazz.jpg',
        };
        if (!/programm/i.test(text)) return draft;
        const later = (days: number) => {
          const d = new Date(day);
          d.setDate(d.getDate() + days);
          return isoDay(d);
        };
        const choices: EventDraft[] = [
          draft,
          { ...draft, title: 'Salsa-Nacht', description: 'Salsa und Bachata, vorher Schnupperkurs.', date: later(2), start: '21:00', end: '02:00', prices: [], category: 'party', image: null },
          { ...draft, title: 'Poetry Slam im Club', description: 'Sechs Slammer, das Publikum entscheidet.', date: later(5), start: '19:30', end: '22:00', prices: [{ label: 'Eintritt', amount: 6 }], category: 'kultur', image: null },
        ];
        return { ...draft, choices };
      },

      async importImage(link) {
        await requireAdmin();
        if (!/^https?:\/\//i.test(link)) throw new ApiError('Das ist kein gültiger Link.', 'unknown');
        // The demo can't download pictures: every link gives a small purple one.
        return imageFromBase64(DEMO_IMPORT_IMAGE, 'image/png');
      },

      async handOverOrganizer(organizerId, email) {
        const data = await requireAdmin();
        const team = data.teamOrganizers.find((o) => o.id === organizerId);
        if (!team) throw new ApiError(ADMIN_ONLY, 'not_allowed');
        const address = normalizeEmail(email);
        const account = data.accounts[address];
        const own = account?.type === 'company' ? data.organizers.find((o) => o.id === account.organizerId) : undefined;
        if (!account || !own || MOCK_ADMIN_EMAILS.includes(address)) throw new ApiError(NO_COMPANY_ACCOUNT, 'not_allowed');
        // Like the database: the team organizer keeps its id and becomes the company's, verified,
        // with the company's own details where it has them.
        const merged: Organizer = {
          id: team.id,
          name: own.name.trim() || team.name,
          ...((own.email ?? team.email) ? { email: own.email ?? team.email } : {}),
          ...((own.phone ?? team.phone) ? { phone: own.phone ?? team.phone } : {}),
          ...((own.address ?? team.address) ? { address: own.address ?? team.address } : {}),
          verified: true,
        };
        const logos = { ...data.logos };
        if (logos[own.id]) logos[team.id] = logos[own.id];
        delete logos[own.id];
        const { [own.id]: _status, ...verification } = data.verification;
        const company: Profile = { ...account, organizerId: team.id, orgName: merged.name };
        const moved = (id: string) => (id === own.id ? team.id : id);
        await save({
          ...data,
          accounts: { ...data.accounts, [address]: company },
          session: data.session?.id === company.id ? company : data.session,
          organizers: data.organizers.map((o) => (o.id === own.id ? merged : o)),
          teamOrganizers: data.teamOrganizers.filter((o) => o.id !== team.id),
          logos,
          verification: { ...verification, [team.id]: 'verified' },
          // Events keep a copy of their organizer; the team's ones become the company's own.
          events: data.events.map((e) =>
            e.organizer.id === team.id
              ? { ...e, organizer: { ...merged, ...(e.organizer.logo ? { logo: e.organizer.logo } : {}) }, createdBy: company.id }
              : e.organizer.id === own.id
                ? { ...e, organizer: { ...merged, ...(e.organizer.logo ? { logo: e.organizer.logo } : {}) } }
                : e,
          ),
          reports: data.reports.map((r) => (r.target === 'organizer' && r.id === own.id ? { ...r, id: team.id } : r)),
          hidden: Object.fromEntries(
            Object.entries(data.hidden).map(([who, list]) => [who, { ...list, organizers: [...new Set(list.organizers.map(moved))] }]),
          ),
        });
      },

      async welcome(organizerId) {
        const data = await requireAdmin();
        if (!allOrganizers(data).some((o) => o.id === organizerId)) throw new ApiError('Das gibt es nicht mehr. Bitte lade die Liste neu.', 'not_allowed');
        const today = berlinDay(Date.now());
        const own = allEvents(data).filter((e) => e.organizer.id === organizerId);
        const coming = own.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
        const event = coming[0] ?? [...own].sort((a, b) => b.date.localeCompare(a.date))[0];
        if (!event) return null;
        return {
          eventId: event.id,
          title: event.title,
          date: event.date,
          start: event.start,
          dealTitle: event.deal?.title,
          dealCode: event.deal?.code,
          dealTerms: event.deal?.terms || undefined,
        };
      },

      async funnel(days) {
        await requireAdmin();
        const since = Date.now() - Math.min(Math.max(Math.round(days) || 7, 1), 90) * 86_400_000;
        const recent = mockSteps.filter((s) => s.at >= since);
        return FUNNEL_ORDER.map((step) => {
          const rows = recent.filter((s) => s.step === step);
          return { step, visits: rows.length, web: rows.filter((s) => s.platform === 'web').length };
        });
      },

      async betaWeeks(count) {
        const data = await requireAdmin();
        if (!Number.isInteger(count) || count < 1 || count > 26) throw new ApiError('So viele Wochen gibt es hier nicht.', 'not_allowed');
        const accounts = Object.values(data.accounts);
        const team = new Set(['demo-team', ...accounts.filter((a) => MOCK_ADMIN_EMAILS.includes(a.email.trim().toLowerCase())).map((a) => a.id)]);
        const people = accounts.filter((a) => a.type === 'user' && !team.has(a.id));
        // Activity: saves and vouchers of everyone but the team, as [account, time].
        const saves = Object.entries(data.likedAt)
          .map(([key, at]) => [key.split(' ')[0], at] as const)
          .filter(([account]) => !team.has(account));
        const claims = Object.entries(data.claims).flatMap(([account, list]) => (team.has(account) ? [] : list.map((c) => [account, c.claimedAt] as const)));
        const activity = [...saves, ...claims];
        const real = data.events.filter((e) => !team.has(e.createdBy ?? ''));
        return Array.from({ length: count }, (_, i) => {
          const week = berlinWeek(i);
          const active = new Set(activity.filter(([, at]) => inWeek(at, week)).map(([account]) => account));
          const before = new Set(activity.filter(([, at]) => berlinDay(at) < week.from).map(([account]) => account));
          const events = real.filter((e) => inWeek(e.date, week));
          return {
            weekFrom: week.from,
            weekTo: week.to,
            // The mock doesn't know when an account was made; sign-ups on this device count as this week's.
            peopleNew: i === 0 ? people.length : 0,
            peopleTotal: people.length,
            active: active.size,
            returning: [...active].filter((account) => before.has(account)).length,
            saves: saves.filter(([, at]) => inWeek(at, week)).length,
            vouchers: claims.filter(([, at]) => inWeek(at, week)).length,
            views: Object.values(data.views).flat().filter((at) => inWeek(at, week)).length,
            events: events.length,
            organizersActive: new Set(events.map((e) => e.organizer.id)).size,
            companiesVerified: data.organizers.filter((o) => statusOf(data, o.id) === 'verified').length,
            waitlist: 0,
          };
        });
      },
    },

    funnel: {
      async track(step, visit, platform) {
        try {
          if (!FUNNEL_ORDER.includes(step) || !visit) return;
          // The team's own clicks are not counted (as on Supabase).
          if ((await load()).session?.admin) return;
          if (mockSteps.some((s) => s.visit === visit && s.step === step)) return;
          mockSteps.push({ step, visit, platform, at: Date.now() });
          if (mockSteps.length > 500) mockSteps.shift();
        } catch {
          // Counting is best effort.
        }
      },
    },

    errors: {
      // On the device there is no one to tell: keep the last few in memory (tests read them).
      async report(error) {
        mockErrors.push(error);
        if (mockErrors.length > 20) mockErrors.shift();
      },
    },
  };
}
