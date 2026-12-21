import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

import {
  adminCompanyFromRow,
  adminBetaFromRow,
  adminPartnerFromRow,
  adminTeamOrganizerFromRow,
  adminWelcomeFromRow,
  adminReportFromRow,
  eventFromCard,
  isUploadedPath,
  organizerFromCard,
  organizerFromRow,
  profileFromRows,
  signUpMetadata,
  storageUrl,
  type AdminCompanyRow,
  type AdminBetaRow,
  type AdminPartnerRow,
  type AdminTeamOrganizerRow,
  type AdminWelcomeRow,
  type AdminReportRow,
  type EventCardRow,
  type OrganizerRow,
  type ProfileRow,
} from '@/api/supabase-map';
import { ApiError, type Backend, type EventDraft, type DealClaim, type FunnelStep, type EventQuery, type EventStats, type NewEventInput, type NewFeedMedia, type NewPhoto, type Profile } from '@/api/types';
import { MIN_AGE } from '@/lib/birthday';
import { ADMIN_ONLY, eventOrganizerId, LAST_TEAM_MEMBER, NO_COMPANY_ACCOUNT, ORGANIZER_EXISTS, ORGANIZER_NAME_TAKEN, REOPEN_TAKEN } from '@/lib/admin';
import { PRICE_MAX } from '@/lib/filters';
import { REPORT_DETAILS_MAX, REPORT_LIMIT, REPORT_TARGET_GONE } from '@/lib/reports';
import { imageFromBase64 } from '@/lib/imageFile';
import { readFileBytes } from '@/lib/readFile';
import { isoDay } from '@/lib/schedule';
import { addDays, upcoming } from '@/lib/upcoming';
import { base64ToBytes, coverPath, FEED_POSITION, feedPath, MAX_VIDEO_BYTES, photoPath } from '@/lib/upload';

/**
 * The backend on Supabase (EU, Frankfurt). Selected in `src/api/index.ts` when
 * EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set; the schema lives in
 * `supabase/migrations/`. The session is kept in AsyncStorage (localStorage on the web).
 */

type PostgrestLikeError = { message?: string; code?: string; status?: number; name?: string } | null;

const INVALID_CODE = 'Der Code ist ungültig oder abgelaufen.';
const MINIMUM_AGE = `Das hat nicht geklappt. Bitte prüf deinen Geburtstag: hyve up ist erst ab ${MIN_AGE} Jahren.`;

/** Turns a Supabase error into an ApiError with a German message the screens can show. */
export function toApiError(error: PostgrestLikeError | Error | unknown): ApiError {
  if (error instanceof ApiError) return error;
  const e = (error ?? {}) as { message?: string; code?: string; status?: number; name?: string };
  const message = e.message ?? '';
  if (e.name === 'TypeError' || /fetch|network/i.test(message)) {
    return new ApiError('Keine Verbindung. Bitte prüfe dein Internet und versuche es noch einmal.', 'network');
  }
  if (e.code === 'invalid_credentials' || /invalid login credentials/i.test(message)) {
    return new ApiError('E-Mail oder Passwort ist falsch.', 'invalid_credentials');
  }
  if (e.code === 'email_not_confirmed' || /email not confirmed/i.test(message)) {
    return new ApiError('Bitte bestätige zuerst deine E-Mail-Adresse mit dem Code.', 'email_not_confirmed');
  }
  if (e.code === 'otp_expired' || /token has expired|invalid.*(otp|token)/i.test(message)) {
    return new ApiError(INVALID_CODE, 'invalid_code');
  }
  if (e.code === 'user_already_exists' || e.code === 'email_exists' || /already registered/i.test(message)) {
    return new ApiError('Diese E-Mail-Adresse ist schon registriert.', 'email_taken');
  }
  if (e.code === 'weak_password' || /password should be/i.test(message)) {
    return new ApiError('Das Passwort ist zu schwach. Bitte nimm mindestens 8 Zeichen.', 'not_allowed');
  }
  if (e.code === 'over_email_send_rate_limit' || e.status === 429) {
    return new ApiError('Zu viele Versuche. Bitte warte kurz und versuche es dann noch einmal.', 'not_allowed');
  }
  if (e.code === '42501' || /not signed in/i.test(message)) {
    return new ApiError('Bitte melde dich zuerst an.', 'not_signed_in');
  }
  // The database refuses birthdays under 16 (migration 20261221010000_minimum_age). On a sign-up
  // Supabase Auth only passes on "Database error saving new user"; the trigger above stores
  // everything else it can, so the age is the one reason left.
  if ((e.code === '23514' && /16 Jahren/.test(message)) || /database error saving new user/i.test(message)) {
    return new ApiError(MINIMUM_AGE, 'not_allowed');
  }
  if (e.code === '23505') {
    return new ApiError('Das gibt es schon. Bitte wähle etwas anderes.', 'not_allowed');
  }
  return new ApiError('Etwas ist schiefgelaufen. Bitte versuche es noch einmal.', 'unknown');
}

/** Throws the error of a Supabase result as an ApiError, otherwise returns its data. */
function unwrap<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw toApiError(result.error);
  return result.data;
}

/** Throws the error of a Supabase auth result, if any. */
function check(result: { error: unknown }) {
  if (result.error) throw toApiError(result.error);
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Storage buckets with per-account folders (`<user id>/...`), see the initial migration. */
/** Media taken over from another event (`copyMedia`). */
type CopiedMedia = { cover?: string; feed?: { url: string; kind: 'image' | 'video' }; files: string[] };

export const UPLOAD_BUCKETS = ['event-media', 'avatars', 'logos'] as const;
const PAGE = 1000;
/** Where `api/event-import.js` runs: the same site on the web (hyveup.de, previews), hyveup.de in the apps. */
const IMPORT_BASE = Platform.OS === 'web' ? '' : 'https://hyveup.de';

export function createSupabaseBackend(url: string, anonKey: string, client?: SupabaseClient): Backend {
  const supabase =
    client ??
    createClient(url, anonKey, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    });

  async function currentUser(): Promise<User | null> {
    const { data } = await supabase.auth.getSession();
    return data.session?.user ?? null;
  }

  async function requireUser() {
    const user = await currentUser();
    if (!user) throw new ApiError('Bitte melde dich zuerst an.', 'not_signed_in');
    return user;
  }

  /** One call to `api/event-import.js` ("Von Website übernehmen"), with the team member's session. */
  async function importRequest<T>(payload: { url: string } | { image: string }): Promise<T> {
    await requireUser();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new ApiError('Bitte melde dich zuerst an.', 'not_signed_in');
    let res: Response;
    try {
      res = await fetch(`${IMPORT_BASE}/api/event-import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new ApiError('Keine Verbindung. Bitte versuch es gleich noch einmal.', 'network');
    }
    const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!res.ok || !body || body.error) {
      throw new ApiError(body?.error ?? 'Das hat nicht geklappt. Bitte trag das Event von Hand ein.', res.status === 403 ? 'not_allowed' : 'unknown');
    }
    return body;
  }

  /** The account's `profiles` row and, for companies, its organizer row. */
  async function loadRows(user: User) {
    const [profile, organizer] = await Promise.all([
      supabase.from('profiles').select('id, account_type, first_name, last_name, username, bio, city, avatar_url').eq('id', user.id).maybeSingle(),
      supabase
        .from('organizers')
        .select('id, name, phone, email, address, logo_url, verification_status')
        .eq('owner_id', user.id)
        .maybeSingle(),
    ]);
    const row = unwrap(profile) as ProfileRow | null;
    if (!row) throw new ApiError('Dein Profil wurde nicht gefunden. Bitte melde dich noch einmal an.', 'unknown');
    return { row, organizer: unwrap(organizer) as OrganizerRow | null };
  }

  async function loadProfile(user: User): Promise<Profile> {
    const [{ row, organizer }, admin] = await Promise.all([loadRows(user), isAdmin()]);
    const profile = profileFromRows(row, user.email ?? '', organizer, url);
    return admin ? { ...profile, admin: true } : profile;
  }

  /** Whether the account belongs to the hyve up team; false when that can't be asked (yet). */
  async function isAdmin(): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('is_admin');
      return !error && data === true;
    } catch {
      return false;
    }
  }

  /** Calls a team-only function; its refusals become German messages. */
  const ADMIN_GONE = 'Das gibt es nicht mehr. Bitte lade die Liste neu.';
  async function adminRpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
    await requireUser();
    const { data, error } = await supabase.rpc(fn, args);
    if (!error) return data as T;
    const code = (error as { code?: string }).code;
    if (code === '42501') throw new ApiError(ADMIN_ONLY, 'not_allowed');
    if (code === 'P0002') throw new ApiError(ADMIN_GONE, 'not_allowed');
    if (code === '23505') throw new ApiError(REOPEN_TAKEN, 'not_allowed');
    throw toApiError(error);
  }

  /**
   * Profile picture (people, `avatars` bucket, `profiles.avatar_url`) or logo (companies, `logos`
   * bucket, `organizers.logo_url`): uploads the new file first, links it, then deletes the old one.
   */
  async function setPhoto(photo: NewPhoto | null): Promise<Profile> {
    const user = await requireUser();
    const { row, organizer } = await loadRows(user);
    const logo = row.account_type === 'company' && organizer;
    const bucket = logo ? 'logos' : 'avatars';
    const old = logo ? organizer.logo_url : row.avatar_url;
    let path: string | null = null;
    if (photo) {
      path = photoPath(user.id, logo ? 'logo' : 'avatar');
      let bytes: Uint8Array;
      try {
        bytes = base64ToBytes(photo.data);
      } catch {
        throw new ApiError('Das Bild konnte nicht verarbeitet werden. Bitte wähle ein anderes.', 'unknown');
      }
      const { error } = await supabase.storage.from(bucket).upload(path, bytes, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
      if (error) {
        throw new ApiError(
          `${logo ? 'Das Logo' : 'Das Profilbild'} konnte nicht hochgeladen werden. Bitte prüfe deine Verbindung und versuche es noch einmal.`,
          'network',
        );
      }
    }
    const linked = logo
      ? await supabase.from('organizers').update({ logo_url: path }).eq('id', organizer.id)
      : await supabase.from('profiles').update({ avatar_url: path }).eq('id', user.id);
    if (linked.error) {
      if (path) await supabase.storage.from(bucket).remove([path]).catch(() => undefined);
      throw toApiError(linked.error);
    }
    // A leftover old file is not worth failing over; account deletion empties the folder anyway.
    if (isUploadedPath(old) && old !== path) await supabase.storage.from(bucket).remove([old]).catch(() => undefined);
    return loadProfile(user);
  }

  /** Uploads a prepared cover photo (base64 JPEG) into the account's folder; returns its path. */
  async function uploadCover(userId: string, base64: string) {
    const path = coverPath(userId);
    const { error } = await supabase.storage
      .from('event-media')
      .upload(path, base64ToBytes(base64), { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
    if (error) {
      throw new ApiError('Das Titelbild konnte nicht hochgeladen werden. Bitte prüfe deine Verbindung und versuche es noch einmal.', 'network');
    }
    return path;
  }

  /**
   * Uploads a new "Feed" picture (base64 JPEG) or video into the account's folder; returns its path.
   * Nothing to upload (missing or null) returns null.
   */
  async function uploadFeed(userId: string, feed: NewFeedMedia | null | undefined) {
    if (!feed) return null;
    const failed = `${feed.kind === 'video' ? 'Das Video' : 'Das Bild'} für den Feed konnte nicht hochgeladen werden. Bitte prüfe deine Verbindung und versuche es noch einmal.`;
    let bytes: Uint8Array;
    try {
      bytes = feed.kind === 'image' ? base64ToBytes(feed.data) : await readFileBytes(feed.uri);
    } catch {
      throw new ApiError(failed, 'unknown');
    }
    if (bytes.length > MAX_VIDEO_BYTES) throw new ApiError('Das Video ist zu groß (höchstens 10 MB). Bitte kürze es oder wähle ein anderes.', 'unknown');
    const contentType = feed.kind === 'image' ? 'image/jpeg' : feed.mimeType;
    const path = feedPath(userId, feed.kind === 'image' ? 'jpg' : feed.mimeType === 'video/quicktime' ? 'mov' : 'mp4');
    const { error } = await supabase.storage.from('event-media').upload(path, bytes, { contentType, cacheControl: '31536000', upsert: false });
    if (error) throw new ApiError(failed, 'network');
    return path;
  }

  /** Every file below `prefix` in a bucket (the Storage API lists one folder level at a time). */
  async function filesIn(bucket: string, prefix: string): Promise<string[]> {
    const files: string[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const entries = unwrap(await supabase.storage.from(bucket).list(prefix, { limit: PAGE, offset })) ?? [];
      for (const entry of entries) {
        const path = `${prefix}/${entry.name}`;
        // Folders come back without an id.
        if (entry.id) files.push(path);
        else files.push(...(await filesIn(bucket, path)));
      }
      if (entries.length < PAGE) return files;
    }
  }

  const cards = (rows: EventCardRow[] | null) => (rows ?? []).map((row) => eventFromCard(row, url));

  async function getEvent(id: string) {
    // Ids are uuids; anything else (an old link to a sample event) is simply not found.
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const row = unwrap(await supabase.from('event_cards').select('*').eq('id', id).maybeSingle()) as EventCardRow | null;
    return row ? eventFromCard(row, url) : null;
  }

  /** The columns of `events` the app writes, from the form's input. */
  function eventColumns(input: NewEventInput) {
    return {
      title: input.title,
      tagline: input.tagline,
      description: input.description,
      category: input.category,
      starts_on: input.date,
      start_time: input.start,
      end_time: input.end || null,
      venue: input.venue,
      district: input.district,
      city: input.city,
      address: input.address,
      latitude: input.coordinate.latitude,
      longitude: input.coordinate.longitude,
      prices: input.prices,
      website: input.website || null,
    };
  }

  /** Paths of uploaded files (not bundled photos or remote links) among an event's media URLs. */
  const uploadedPaths = (urls: string[]) => urls.filter(isUploadedPath);

  async function mediaOf(eventId: string) {
    const rows = unwrap(await supabase.from('event_media').select('id, url, kind, position').eq('event_id', eventId)) as
      | { id: string; url: string; kind?: 'image' | 'video'; position: number }[]
      | null;
    return rows ?? [];
  }

  /**
   * The cover and/or feed item of an own event for a copy of it. Uploaded files are copied inside
   * the account's folder (deleting one event must not break the other); bundled photos and remote
   * links are reused as they are. `files` lists the new copies, to remove if the copy fails.
   */
  async function copyMedia(eventId: string, userId: string, want: { cover: boolean; feed: boolean }): Promise<CopiedMedia> {
    const result: CopiedMedia = { files: [] };
    if (!want.cover && !want.feed) return result;
    const media = await mediaOf(eventId);
    const copy = async (url: string, to: string) => {
      if (!isUploadedPath(url)) return url;
      const { error } = await supabase.storage.from('event-media').copy(url, to);
      if (error) throw new ApiError('Die Bilder des Events konnten nicht übernommen werden. Bitte prüfe deine Verbindung und versuche es noch einmal.', 'network');
      result.files.push(to);
      return to;
    };
    try {
      const cover = want.cover ? media.find((m) => m.position === 0) : undefined;
      if (cover) result.cover = await copy(cover.url, coverPath(userId));
      const feed = want.feed ? media.find((m) => m.position === FEED_POSITION) : undefined;
      if (feed) {
        const kind = feed.kind ?? 'image';
        const extension = kind === 'image' ? 'jpg' : /\.mov$/i.test(feed.url) ? 'mov' : 'mp4';
        result.feed = { url: await copy(feed.url, feedPath(userId, extension)), kind };
      }
    } catch (e) {
      await removeFiles(result.files);
      throw e;
    }
    return result;
  }

  /** Removes files from the event-media bucket; a leftover file is not worth failing over. */
  async function removeFiles(paths: string[]) {
    if (paths.length) await supabase.storage.from('event-media').remove(paths).catch(() => undefined);
  }

  /**
   * The event if the signed-in person created it or (as one of the team, which the view only
   * marks for the team's organizers and the database checks again) may change it; otherwise a
   * German "not yours" error.
   */
  async function ownEvent(id: string, userId: string) {
    const event = await getEvent(id);
    if (!event) throw new ApiError('Dieses Event gibt es nicht mehr.', 'not_allowed');
    if (event.createdBy !== userId && !(event.organizer.teamManaged && (await isAdmin()))) throw new ApiError('Nur wer das Event erstellt hat, kann es ändern.', 'not_allowed');
    return event;
  }

  return {
    kind: 'supabase',

    auth: {
      async currentProfile() {
        const user = await currentUser();
        if (!user) return null;
        try {
          return await loadProfile(user);
        } catch (error) {
          // Offline at start: keep the session, the screens retry later. A deleted profile signs out.
          if (toApiError(error).code === 'network') throw toApiError(error);
          await supabase.auth.signOut();
          return null;
        }
      },

      async signIn(email, password) {
        const result = await supabase.auth.signInWithPassword({ email: normalizeEmail(email), password });
        check(result);
        if (!result.data.user) throw new ApiError('E-Mail oder Passwort ist falsch.', 'invalid_credentials');
        return loadProfile(result.data.user);
      },

      async signInWithProvider(provider) {
        const name = provider === 'google' ? 'Google' : 'Apple';
        throw new ApiError(`Die Anmeldung mit ${name} kommt bald. Bitte melde dich mit deiner E-Mail an.`, 'not_allowed');
      },

      async signUp(input) {
        const data = unwrap(
          await supabase.auth.signUp({
            email: normalizeEmail(input.email),
            password: input.password,
            options: { data: signUpMetadata(input) },
          }),
        );
        // With e-mail confirmation on, Supabase answers a taken address with a user without identities.
        if (data.user && data.user.identities?.length === 0) {
          throw new ApiError('Diese E-Mail-Adresse ist schon registriert.', 'email_taken');
        }
      },

      async resendSignUpCode(email) {
        unwrap(await supabase.auth.resend({ type: 'signup', email: normalizeEmail(email) }));
      },

      async verifySignUp(email, code) {
        const result = await supabase.auth.verifyOtp({ email: normalizeEmail(email), token: code.trim(), type: 'email' });
        if (result.error) throw toApiError(result.error).code === 'network' ? toApiError(result.error) : new ApiError(INVALID_CODE, 'invalid_code');
        if (!result.data.user) throw new ApiError(INVALID_CODE, 'invalid_code');
        const profile = await loadProfile(result.data.user);
        // A new company waits for verification: tell the owner by e-mail (Edge Function
        // "report-notify", which also mails new companies). Not awaited; the daily live check
        // sends what a lost call left waiting.
        if (profile.type === 'company') {
          try {
            void supabase.functions.invoke('report-notify', { body: {} }).catch(() => undefined);
          } catch {
            // Never let the e-mail stop the sign-up.
          }
        }
        return profile;
      },

      async requestPasswordReset(email) {
        unwrap(await supabase.auth.resetPasswordForEmail(normalizeEmail(email)));
      },

      async verifyPasswordReset(email, code) {
        const result = await supabase.auth.verifyOtp({ email: normalizeEmail(email), token: code.trim(), type: 'recovery' });
        if (result.error) throw toApiError(result.error).code === 'network' ? toApiError(result.error) : new ApiError(INVALID_CODE, 'invalid_code');
      },

      async setNewPassword(password) {
        check(await supabase.auth.updateUser({ password }));
      },

      async updateProfile(patch) {
        const user = await requireUser();
        const current = await loadProfile(user);
        const profileChanges = Object.fromEntries(
          Object.entries({
            first_name: patch.firstName,
            last_name: patch.lastName,
            username: patch.username === undefined ? undefined : patch.username.trim() || null,
            bio: patch.bio,
            city: patch.city,
          }).filter(([, v]) => v !== undefined),
        );
        if (Object.keys(profileChanges).length) {
          unwrap(await supabase.from('profiles').update(profileChanges).eq('id', user.id));
        }
        if (current.organizerId) {
          const organizerChanges = Object.fromEntries(
            Object.entries({ name: patch.orgName, phone: patch.phone, address: patch.address }).filter(([, v]) => v !== undefined),
          );
          if (Object.keys(organizerChanges).length) {
            unwrap(await supabase.from('organizers').update(organizerChanges).eq('id', current.organizerId));
          }
        }
        if (patch.email && normalizeEmail(patch.email) !== normalizeEmail(current.email)) {
          // Supabase e-mails a confirmation link; the address changes once it is confirmed.
          check(await supabase.auth.updateUser({ email: normalizeEmail(patch.email) }));
        }
        return loadProfile(user);
      },

      setPhoto,

      async signOut() {
        check(await supabase.auth.signOut());
      },

      async deleteAccount() {
        const user = await requireUser();
        // The photos of events entered for organizers without an account stay: those events go to
        // another team member. Refused here, before any file is touched, when nobody could take
        // them over.
        const kept = await supabase.rpc('prepare_account_deletion');
        const keptCode = (kept.error as { code?: string } | null)?.code;
        if (keptCode === '55000') throw new ApiError(LAST_TEAM_MEMBER, 'not_allowed');
        // A database without the function yet (a preview before the migration is live) has no
        // such hand-over either: nothing to keep.
        const keptRows = keptCode === 'PGRST202' ? [] : ((unwrap(kept) ?? []) as (string | { url: string })[]);
        const keep = new Set(uploadedPaths(keptRows.map((u) => (typeof u === 'string' ? u : u.url))));
        // Files first: the database may not delete storage objects, and once the account is gone
        // nobody could remove them any more. A failure here stops before anything else is lost.
        for (const bucket of UPLOAD_BUCKETS) {
          const files = (await filesIn(bucket, user.id)).filter((f) => bucket !== 'event-media' || !keep.has(f));
          for (let i = 0; i < files.length; i += PAGE) {
            unwrap(await supabase.storage.from(bucket).remove(files.slice(i, i + PAGE)));
          }
        }
        const deleted = await supabase.rpc('delete_my_account');
        if ((deleted.error as { code?: string } | null)?.code === '55000') throw new ApiError(LAST_TEAM_MEMBER, 'not_allowed');
        unwrap(deleted);
        // The session no longer exists on the server; just forget it on the device.
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      },
    },

    events: {
      async list(query: EventQuery = {}) {
        const filters = query.filters;
        const categories = filters?.categories.length ? filters.categories : null;
        const priceMin = filters?.price[0] ?? 0;
        const priceMax = filters && filters.price[1] < PRICE_MAX ? filters.price[1] : null;

        if (query.bounds) {
          const { north, south, east, west } = query.bounds;
          const rows = unwrap(
            await supabase.rpc('events_in_view', {
              p_south: south,
              p_west: west,
              p_north: north,
              p_east: east,
              p_categories: categories,
              p_on: filters?.date ?? null,
              p_price_min: priceMin,
              p_price_max: priceMax,
            }),
          ) as EventCardRow[] | null;
          const list = cards(rows);
          return query.organizerId ? list.filter((e) => e.organizer.id === query.organizerId) : list;
        }

        let request = supabase.from('event_cards').select('*');
        // Events that are over leave the map and feed (the map functions do the same on the server);
        // an organizer's own list keeps them. Yesterday's events can still run past midnight.
        if (query.organizerId) request = request.eq('organizer_id', query.organizerId);
        else request = request.gte('starts_on', addDays(isoDay(new Date()), -1));
        if (categories) request = request.in('category', categories);
        if (filters?.date) request = request.eq('starts_on', filters.date);
        // No stated price is not "free" (min_price is 0 for both): such events leave a price filter.
        if (priceMin > 0 || priceMax != null) request = request.neq('prices', '[]');
        if (priceMin > 0) request = request.gte('min_price', priceMin);
        if (priceMax != null) request = request.lte('min_price', priceMax);
        const rows = unwrap(await request.order('starts_on').order('start_time').limit(500)) as EventCardRow[] | null;
        return query.organizerId ? cards(rows) : upcoming(cards(rows));
      },

      get: getEvent,

      async create(input: NewEventInput) {
        const user = await requireUser();
        const profile = await loadProfile(user);
        // A copy of an own event: checked before anything is uploaded.
        const source = input.copyMediaFrom ? await ownEvent(input.copyMediaFrom, user.id) : null;
        // The photo goes up first: if that fails, no event without its photo is left behind.
        const coverFile = input.coverData ? await uploadCover(user.id, input.coverData) : null;
        let feedFile: string | null = null;
        let copied: CopiedMedia = { files: [] };
        let inserted: { id: string };
        try {
          feedFile = await uploadFeed(user.id, input.feed);
          if (source) {
            copied = await copyMedia(source.id, user.id, { cover: !coverFile && !input.coverUri, feed: input.feed === undefined });
          }
          inserted = unwrap(
            await supabase
              .from('events')
              .insert({ organizer_id: eventOrganizerId(input, profile.organizerId, source ?? undefined) ?? null, ...eventColumns(input) })
              .select('id')
              .single(),
          ) as { id: string };
        } catch (e) {
          await removeFiles([coverFile, feedFile, ...copied.files].filter((f): f is string => !!f));
          throw e;
        }
        if (input.deal) {
          unwrap(await supabase.from('deals').insert({ event_id: inserted.id, ...input.deal }));
        }
        // Uploaded photos are stored as their path in the bucket; remote images are linked directly.
        const coverUrl = coverFile ?? (input.coverUri && /^https?:\/\//.test(input.coverUri) ? input.coverUri : null) ?? copied.cover ?? null;
        if (coverUrl) {
          unwrap(await supabase.from('event_media').insert({ event_id: inserted.id, url: coverUrl, position: 0 }));
        }
        if (feedFile && input.feed) {
          unwrap(await supabase.from('event_media').insert({ event_id: inserted.id, url: feedFile, kind: input.feed.kind, position: FEED_POSITION }));
        } else if (copied.feed) {
          unwrap(await supabase.from('event_media').insert({ event_id: inserted.id, url: copied.feed.url, kind: copied.feed.kind, position: FEED_POSITION }));
        }
        const event = await getEvent(inserted.id);
        if (!event) throw new ApiError('Das Event wurde gespeichert, konnte aber nicht geladen werden.', 'unknown');
        return event;
      },

      async update(id: string, input: NewEventInput) {
        const user = await requireUser();
        const current = await ownEvent(id, user.id);
        // A new photo goes up first, so a failed upload changes nothing.
        const coverFile = input.coverData ? await uploadCover(user.id, input.coverData) : null;
        let feedFile: string | null = null;
        try {
          feedFile = await uploadFeed(user.id, input.feed);
          unwrap(await supabase.from('events').update(eventColumns(input)).eq('id', id));
        } catch (e) {
          await removeFiles([coverFile, feedFile].filter((f): f is string => !!f));
          throw e;
        }
        if (input.deal) {
          // Changed in place, so vouchers guests already claimed stay valid (an upsert would need read
          // access to the hidden code column); inserted when the event had no deal yet.
          if (current.deal) unwrap(await supabase.from('deals').update(input.deal).eq('event_id', id));
          else unwrap(await supabase.from('deals').insert({ event_id: id, ...input.deal }));
        } else if (current.deal) {
          unwrap(await supabase.from('deals').delete().eq('event_id', id));
        }
        const coverUrl = coverFile ?? (input.coverUri && /^https?:\/\//.test(input.coverUri) ? input.coverUri : null);
        if (coverUrl) {
          const old = (await mediaOf(id)).filter((m) => m.position === 0);
          if (old.length) unwrap(await supabase.from('event_media').delete().in('id', old.map((m) => m.id)));
          unwrap(await supabase.from('event_media').insert({ event_id: id, url: coverUrl, position: 0 }));
          await removeFiles(uploadedPaths(old.map((m) => m.url)));
        }
        // A new feed item replaces the old one; null removes it; missing leaves it alone.
        if (input.feed !== undefined) {
          const old = (await mediaOf(id)).filter((m) => m.position === FEED_POSITION);
          if (old.length) unwrap(await supabase.from('event_media').delete().in('id', old.map((m) => m.id)));
          if (feedFile && input.feed) {
            unwrap(await supabase.from('event_media').insert({ event_id: id, url: feedFile, kind: input.feed.kind, position: FEED_POSITION }));
          }
          await removeFiles(uploadedPaths(old.map((m) => m.url)));
        }
        const event = await getEvent(id);
        if (!event) throw new ApiError('Das Event wurde gespeichert, konnte aber nicht geladen werden.', 'unknown');
        return event;
      },

      async remove(id: string) {
        const user = await requireUser();
        await ownEvent(id, user.id);
        const media = await mediaOf(id);
        unwrap(await supabase.from('events').delete().eq('id', id));
        // The rows went with the event (cascade); the files in storage have to be removed by hand.
        await removeFiles(uploadedPaths(media.map((m) => m.url)));
      },

      async stats() {
        if (!(await currentUser())) return [];
        type Row = { event_id: string; saves: number; vouchers: number; saves_week?: number; vouchers_week?: number; views?: number; views_week?: number };
        const rows = unwrap(await supabase.rpc('my_event_stats')) as Row[] | null;
        // A database from before the week columns (migration 20261115010000) or the views
        // (20261127190000) counts them as 0.
        return (rows ?? []).map(
          (r): EventStats => ({
            eventId: r.event_id,
            saves: Number(r.saves),
            vouchers: Number(r.vouchers),
            savesWeek: Number(r.saves_week ?? 0),
            vouchersWeek: Number(r.vouchers_week ?? 0),
            views: Number(r.views ?? 0),
            viewsWeek: Number(r.views_week ?? 0),
          }),
        );
      },

      async viewed(id) {
        try {
          await supabase.rpc('record_event_view', { p_event: id });
        } catch {
          // Counting is best effort (an older database without the function, or offline).
        }
      },
    },

    organizers: {
      async get(id) {
        if (id.startsWith('user:')) {
          // People without an organizer: name and id come from their events.
          const row = unwrap(
            await supabase.from('event_cards').select('*').eq('organizer_id', id).limit(1).maybeSingle(),
          ) as EventCardRow | null;
          return row ? organizerFromCard(row, url) : null;
        }
        if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
        const row = unwrap(
          await supabase
            .from('organizers')
            .select('id, name, phone, email, address, logo_url, verification_status')
            .eq('id', id)
            .maybeSingle(),
        ) as OrganizerRow | null;
        return row ? organizerFromRow(row, url) : null;
      },
    },

    likes: {
      async list() {
        if (!(await currentUser())) return [];
        const rows = unwrap(await supabase.from('likes').select('event_id')) as { event_id: string }[] | null;
        return (rows ?? []).map((r) => r.event_id);
      },

      async set(eventId, liked) {
        const user = await requireUser();
        if (liked) {
          const { error } = await supabase.from('likes').insert({ user_id: user.id, event_id: eventId });
          // Already liked (duplicate key) is fine.
          if (error && (error as { code?: string }).code !== '23505') throw toApiError(error);
        } else {
          unwrap(await supabase.from('likes').delete().eq('user_id', user.id).eq('event_id', eventId));
        }
      },
    },

    deals: {
      async claim(eventId) {
        await requireUser();
        const { data, error } = await supabase.rpc('claim_voucher', { p_event_id: eventId });
        if (error) {
          if ((error as { code?: string }).code === 'P0002') throw new ApiError('Für dieses Event gibt es keinen Deal.', 'not_allowed');
          throw toApiError(error);
        }
        const row = (Array.isArray(data) ? data[0] : data) as { event_id: string; code: string; claimed_at: string } | undefined;
        if (!row) throw new ApiError('Etwas ist schiefgelaufen. Bitte versuche es noch einmal.', 'unknown');
        return { eventId: row.event_id, code: row.code, claimedAt: row.claimed_at };
      },

      async claims() {
        if (!(await currentUser())) return [];
        const rows = unwrap(await supabase.rpc('my_vouchers')) as { event_id: string; code: string | null; claimed_at: string }[] | null;
        return (rows ?? []).map((r): DealClaim => ({ eventId: r.event_id, code: r.code ?? '', claimedAt: r.claimed_at }));
      },
    },

    reports: {
      async send({ target, id, reason, details }) {
        await requireUser();
        const { error } = await supabase.rpc('report_content', {
          p_target_type: target,
          p_target_id: id,
          p_reason: reason,
          p_details: details?.trim().slice(0, REPORT_DETAILS_MAX) || null,
        });
        if (!error) {
          // Tell the owner by e-mail (Edge Function "report-notify"). Not awaited: the report is saved
          // either way, and a missed e-mail goes out with the next report.
          try {
            void supabase.functions.invoke('report-notify', { body: {} }).catch(() => undefined);
          } catch {
            // Never let the e-mail stop the report.
          }
          return;
        }
        const code = (error as { code?: string }).code;
        if (code === 'P0002') throw new ApiError(REPORT_TARGET_GONE, 'not_allowed');
        if (code === '54000') throw new ApiError(REPORT_LIMIT, 'not_allowed');
        throw toApiError(error);
      },
    },

    hidden: {
      async list() {
        if (!(await currentUser())) return { events: [], organizers: [] };
        const rows = unwrap(await supabase.from('hidden_content').select('target_type, target_id')) as
          | { target_type: 'event' | 'organizer'; target_id: string }[]
          | null;
        const of = (type: string) => (rows ?? []).filter((r) => r.target_type === type).map((r) => r.target_id);
        return { events: of('event'), organizers: of('organizer') };
      },

      async set(target, id, hidden) {
        const user = await requireUser();
        const targetId = id.toLowerCase();
        if (hidden) {
          const { error } = await supabase.from('hidden_content').insert({ user_id: user.id, target_type: target, target_id: targetId });
          // Already hidden (duplicate key) is fine.
          if (error && (error as { code?: string }).code !== '23505') throw toApiError(error);
        } else {
          unwrap(
            await supabase.from('hidden_content').delete().eq('user_id', user.id).eq('target_type', target).eq('target_id', targetId),
          );
        }
      },
    },

    admin: {
      async numbers() {
        const n = (await adminRpc<Record<string, number> | null>('admin_numbers')) ?? {};
        const v = (key: string) => Number(n[key] ?? 0);
        return {
          people: v('people'),
          peopleWeek: v('people_week'),
          companies: v('companies'),
          companiesPending: v('companies_pending'),
          eventsUpcoming: v('events_upcoming'),
          savesWeek: v('saves_week'),
          vouchersWeek: v('vouchers_week'),
          viewsWeek: v('views_week'),
          waitlist: v('waitlist'),
          reportsOpen: v('reports_open'),
          errorsDay: v('errors_day'),
        };
      },

      async companies() {
        const rows = (await adminRpc<AdminCompanyRow[] | null>('admin_companies')) ?? [];
        return rows.map(adminCompanyFromRow);
      },

      async setVerification(organizerId, status) {
        await adminRpc('admin_set_verification', { p_organizer: organizerId, p_status: status });
      },

      async reports(open) {
        const rows = (await adminRpc<AdminReportRow[] | null>('admin_reports', { p_open: open })) ?? [];
        return rows.map(adminReportFromRow);
      },

      async setReportStatus(id, status) {
        await adminRpc('admin_set_report_status', { p_report: id, p_status: status });
      },

      async removeEvent(eventId) {
        const urls = (await adminRpc<(string | { url: string })[] | null>('admin_remove_event', { p_event: eventId })) ?? [];
        // The rows went with the event; the uploaded files are removed through the Storage API
        // (the team may delete event media of every account).
        await removeFiles(uploadedPaths(urls.map((u) => (typeof u === 'string' ? u : u.url))));
      },

      async partnerNumbers(weeksBack) {
        const rows = (await adminRpc<AdminPartnerRow[] | null>('admin_partner_numbers', { p_weeks_back: weeksBack })) ?? [];
        return rows.map(adminPartnerFromRow);
      },

      async funnel(days) {
        const rows = (await adminRpc<{ step: FunnelStep; visits: number | string; web: number | string }[] | null>('admin_funnel', { p_days: days })) ?? [];
        return rows.map((r) => ({ step: r.step, visits: Number(r.visits ?? 0), web: Number(r.web ?? 0) }));
      },

      async betaWeeks(weeks) {
        const rows = (await adminRpc<AdminBetaRow[] | null>('admin_beta_weeks', { p_weeks: weeks })) ?? [];
        return rows.map(adminBetaFromRow);
      },

      async teamOrganizers() {
        const rows = (await adminRpc<AdminTeamOrganizerRow[] | null>('admin_team_organizers')) ?? [];
        return rows.map((row) => adminTeamOrganizerFromRow(row, url));
      },

      async createOrganizer(input) {
        try {
          return await adminRpc<string>('admin_create_organizer', {
            p_name: input.name,
            p_email: input.email ?? null,
            p_phone: input.phone ?? null,
            p_address: input.address ?? null,
          });
        } catch (e) {
          // adminRpc reads 23505 as a repeated report; here it is a name the team already added.
          if (e instanceof ApiError && e.message === REOPEN_TAKEN) throw new ApiError(ORGANIZER_EXISTS, 'not_allowed');
          throw e;
        }
      },

      async updateOrganizer(organizerId, input) {
        try {
          await adminRpc<null>('admin_update_organizer', {
            p_organizer: organizerId,
            p_name: input.name,
            p_email: input.email ?? null,
            p_phone: input.phone ?? null,
            p_address: input.address ?? null,
          });
        } catch (e) {
          if (e instanceof ApiError && e.message === REOPEN_TAKEN) throw new ApiError(ORGANIZER_NAME_TAKEN, 'not_allowed');
          throw e;
        }
      },

      async setOrganizerLogo(organizerId, photo) {
        await requireUser();
        let path: string | null = null;
        if (photo) {
          // In the organizer's team folder, so every team member can replace it later.
          path = photoPath(`team/${organizerId}`, 'logo');
          let bytes: Uint8Array;
          try {
            bytes = base64ToBytes(photo.data);
          } catch {
            throw new ApiError('Das Bild konnte nicht verarbeitet werden. Bitte wähle ein anderes.', 'unknown');
          }
          const { error } = await supabase.storage.from('logos').upload(path, bytes, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
          if (error) throw new ApiError('Das Logo konnte nicht hochgeladen werden. Bitte prüfe deine Verbindung und versuche es noch einmal.', 'network');
        }
        let old: string | null;
        try {
          old = await adminRpc<string | null>('admin_set_organizer_logo', { p_organizer: organizerId, p_path: path });
        } catch (e) {
          if (path) await supabase.storage.from('logos').remove([path]).catch(() => undefined);
          throw e;
        }
        // Only files in the team folder; a leftover is not worth failing over.
        if (isUploadedPath(old) && old !== path && old.startsWith('team/')) await supabase.storage.from('logos').remove([old]).catch(() => undefined);
        return storageUrl(path, url, 'logos') ?? null;
      },

      async handOverOrganizer(organizerId, email) {
        try {
          await adminRpc<string>('admin_hand_over_organizer', { p_organizer: organizerId, p_email: email.trim().toLowerCase() });
        } catch (e) {
          // adminRpc reads P0002 as "gone"; here it means no confirmed company account has this address.
          if (e instanceof ApiError && e.message === ADMIN_GONE) throw new ApiError(NO_COMPANY_ACCOUNT, 'not_allowed');
          throw e;
        }
      },

      async importEvent(link) {
        return importRequest<EventDraft>({ url: link });
      },

      async importImage(link) {
        const body = await importRequest<{ type: string; data: string }>({ image: link });
        if (!body.data || !body.type) throw new ApiError('Das Bild konnte nicht übernommen werden. Bitte lade es selbst hoch.', 'unknown');
        return imageFromBase64(body.data, body.type);
      },

      async welcome(organizerId) {
        const rows = (await adminRpc<AdminWelcomeRow[] | null>('admin_company_welcome', { p_organizer: organizerId })) ?? [];
        return rows[0] ? adminWelcomeFromRow(rows[0]) : null;
      },
    },

    funnel: {
      async track(step, visit, platform) {
        try {
          // Anonymous: a random id for this visit, never who.
          await supabase.rpc('track_app_step', { p_step: step, p_visit: visit, p_platform: platform });
        } catch {
          // Best effort (offline, or the migration is not live yet).
        }
      },
    },

    errors: {
      async report(error) {
        try {
          // Anonymous: the database stores whether someone is signed in, never who.
          await supabase.rpc('report_client_error', {
            p_message: error.message,
            p_stack: error.stack ?? null,
            p_route: error.route ?? null,
            p_platform: error.platform,
            p_app_version: error.appVersion ?? null,
            p_fatal: error.fatal,
          });
        } catch {
          // Best effort (offline, or the migration is not live yet).
        }
      },
    },
  };
}
