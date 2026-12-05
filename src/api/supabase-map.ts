import type { ImageSourcePropType } from 'react-native';

import { bundledImages } from '@/api/photo';
import type { AdminBetaWeek, AdminCompany, AdminPartnerWeek, AdminTeamOrganizer, AdminWelcome, AdminReport, Profile, ReportReason, ReportStatus, VerificationStatus } from '@/api/types';
import { termsVersion } from '@/content/legal';
import { eventImages, type CategoryId, type Deal, type FeedMedia, type HyveEvent, type Organizer } from '@/data/events';
import { FEED_POSITION } from '@/lib/upload';

/**
 * Pure mapping between the Supabase rows (see supabase/migrations) and the app's types. Kept apart
 * from the client so it can be unit-tested without a network.
 */

/** A row of the `event_cards` view (also returned by `events_in_view` and `events_near`). */
export type EventCardRow = {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: CategoryId;
  starts_on: string;
  start_time: string;
  end_time: string | null;
  venue: string;
  district: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  prices: { label: string; amount: number }[] | null;
  min_price?: number | string;
  website?: string | null;
  is_popular: boolean;
  is_event_of_the_day: boolean;
  likes_count: number;
  created_by: string | null;
  organizer_id: string;
  organizer_name: string;
  organizer_logo_url: string | null;
  organizer_verified: boolean;
  organizer_phone: string | null;
  organizer_email: string | null;
  organizer_address: string | null;
  /** Missing in rows from before migration 20261203010000. */
  organizer_team_managed?: boolean;
  deal: Deal | null;
  /** Ordered by position; `position` is missing in rows from before migration 20261022010000. */
  media: { kind: 'image' | 'video'; url: string; position?: number }[] | null;
};

export type ProfileRow = {
  id: string;
  account_type: 'user' | 'company';
  first_name: string;
  last_name: string;
  username: string | null;
  bio: string;
  city: string;
  /** Path in the `avatars` bucket (missing in rows read before profile pictures existed). */
  avatar_url?: string | null;
};

export type OrganizerRow = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  logo_url: string | null;
  verification_status: 'pending' | 'verified' | 'rejected';
};

/**
 * A stored media URL as something the app can load: `bundled:<name>` and full URLs as they are,
 * anything else as the public URL of that path in the given storage bucket.
 */
export function storageUrl(url: string | null | undefined, supabaseUrl: string, bucket = 'event-media'): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('bundled:') || /^https?:\/\//.test(url)) return url;
  const base = supabaseUrl.replace(/\/+$/, '');
  return `${base}/storage/v1/object/public/${bucket}/${url.replace(/^\/+/, '')}`;
}

/** Whether a stored media URL is a file uploaded to storage (not a bundled photo or a remote link). */
export const isUploadedPath = (url: string | null | undefined): url is string => !!url && !url.startsWith('bundled:') && !/^https?:\/\//.test(url);

/**
 * Turns a stored media URL into an image source: `bundled:<name>` for the photos that ship with the
 * app, a full URL as is, anything else as a path in the given public storage bucket.
 */
export function mediaSource(url: string | null | undefined, supabaseUrl: string, bucket = 'event-media'): ImageSourcePropType | undefined {
  const resolved = storageUrl(url, supabaseUrl, bucket);
  if (!resolved) return undefined;
  if (resolved.startsWith('bundled:')) return bundledImages[resolved.slice('bundled:'.length)];
  return { uri: resolved };
}

/** "22:00:00" → "22:00". */
export const hhmm = (time: string | null | undefined) => (time ?? '').slice(0, 5);

const orUndefined = <T>(value: T | null | undefined) => (value == null ? undefined : value);

export function organizerFromCard(row: EventCardRow, supabaseUrl: string): Organizer {
  return {
    id: row.organizer_id,
    name: row.organizer_name,
    phone: orUndefined(row.organizer_phone),
    email: orUndefined(row.organizer_email),
    address: orUndefined(row.organizer_address),
    verified: row.organizer_verified,
    logo: mediaSource(row.organizer_logo_url, supabaseUrl, 'logos'),
    ...(row.organizer_team_managed ? { teamManaged: true } : {}),
  };
}

export function organizerFromRow(row: OrganizerRow, supabaseUrl: string): Organizer {
  return {
    id: row.id,
    name: row.name,
    phone: orUndefined(row.phone),
    email: orUndefined(row.email),
    address: orUndefined(row.address),
    verified: row.verification_status === 'verified',
    logo: mediaSource(row.logo_url, supabaseUrl, 'logos'),
  };
}

/** The "Feed" item among an event's media: the row at `FEED_POSITION`, or else its first video. */
export function feedFromMedia(media: EventCardRow['media'], supabaseUrl: string): FeedMedia | undefined {
  const rows = media ?? [];
  const item = rows.find((m) => m.position === FEED_POSITION) ?? rows.find((m) => m.kind === 'video');
  const source = mediaSource(item?.url, supabaseUrl);
  if (!item || !source) return undefined;
  if (item.kind === 'image') return { kind: 'image', source };
  return typeof source === 'object' && !Array.isArray(source) && source.uri ? { kind: 'video', uri: source.uri } : undefined;
}

export function eventFromCard(row: EventCardRow, supabaseUrl: string): HyveEvent {
  const images = (row.media ?? [])
    .filter((m) => m.kind === 'image' && m.position !== FEED_POSITION)
    .map((m) => mediaSource(m.url, supabaseUrl))
    .filter((image): image is ImageSourcePropType => image != null);
  const feed = feedFromMedia(row.media, supabaseUrl);
  return {
    id: row.id,
    title: row.title,
    tagline: row.tagline,
    description: row.description,
    category: row.category,
    date: row.starts_on,
    start: hhmm(row.start_time),
    end: hhmm(row.end_time),
    venue: row.venue,
    district: row.district,
    city: row.city,
    address: row.address,
    coordinate: { latitude: Number(row.latitude), longitude: Number(row.longitude) },
    prices: (row.prices ?? []).map((p) => ({ label: p.label, amount: Number(p.amount) })),
    deal: orUndefined(row.deal),
    ...(row.website ? { website: row.website } : {}),
    organizer: organizerFromCard(row, supabaseUrl),
    images: images.length ? images : [eventImages.workshop],
    ...(feed ? { feed } : {}),
    likes: row.likes_count,
    ...(row.created_by ? { createdBy: row.created_by } : {}),
    popular: row.is_popular,
    eventOfTheDay: row.is_event_of_the_day,
  };
}

/**
 * The app's profile from its rows. `photo` is the profile picture for people and the organizer's
 * logo for companies, as a loadable URL (or `bundled:<name>`), null when there is none.
 */
export function profileFromRows(row: ProfileRow, email: string, organizer: OrganizerRow | null | undefined, supabaseUrl: string): Profile {
  const company = row.account_type === 'company';
  const photo = company ? storageUrl(organizer?.logo_url, supabaseUrl, 'logos') : storageUrl(row.avatar_url, supabaseUrl, 'avatars');
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    username: row.username ?? '',
    bio: row.bio,
    city: row.city,
    email,
    type: row.account_type,
    photo: photo ?? null,
    ...(company && organizer
      ? {
          orgName: organizer.name,
          phone: orUndefined(organizer.phone),
          address: orUndefined(organizer.address),
          organizerId: organizer.id,
        }
      : null),
  };
}

/**
 * Sign-up metadata read by the `handle_new_user` trigger. It stays on the auth user, so
 * `terms_version` records which Nutzungsbedingungen were accepted (the user's `created_at` says when).
 */
export function signUpMetadata(input: {
  type: 'user' | 'company';
  firstName?: string;
  lastName?: string;
  username?: string;
  birthday?: string;
  orgName?: string;
  phone?: string;
  address?: string;
  city?: string;
}) {
  const entries = {
    account_type: input.type,
    first_name: input.firstName,
    last_name: input.lastName,
    username: input.username,
    birthday: input.birthday,
    org_name: input.orgName,
    phone: input.phone,
    address: input.address,
    city: input.city,
  };
  return {
    ...Object.fromEntries(Object.entries(entries).filter(([, v]) => v != null && String(v).trim() !== '')),
    terms_version: termsVersion,
  };
}

/** A row of `admin_companies()`. */
export type AdminCompanyRow = {
  organizer_id: string;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  verification_status: VerificationStatus;
  created_at: string;
  events: number;
  upcoming_events: number;
};

export function adminCompanyFromRow(row: AdminCompanyRow): AdminCompany {
  return {
    organizerId: row.organizer_id,
    name: row.name,
    contactName: row.contact_name || undefined,
    email: row.email || undefined,
    phone: row.phone || undefined,
    address: row.address || undefined,
    status: row.verification_status,
    createdAt: row.created_at,
    events: Number(row.events ?? 0),
    upcomingEvents: Number(row.upcoming_events ?? 0),
  };
}

/** A row of `admin_partner_numbers()`. */
export type AdminPartnerRow = {
  organizer_id: string;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  verification_status: VerificationStatus;
  week_from: string | Date;
  week_to: string | Date;
  events_week: number;
  views_week: number;
  saves_week: number;
  vouchers_week: number;
  saves_prev_week: number;
  vouchers_prev_week: number;
  saves_total: number;
  vouchers_total: number;
};

/** "YYYY-MM-DD" from a Postgres date (a string from PostgREST). */
const day = (value: string | Date) => (typeof value === 'string' ? value.slice(0, 10) : value.toISOString().slice(0, 10));

export function adminPartnerFromRow(row: AdminPartnerRow): AdminPartnerWeek {
  const n = (value: number | null | undefined) => Number(value ?? 0);
  return {
    organizerId: row.organizer_id,
    name: row.name,
    contactName: row.contact_name || undefined,
    email: row.email || undefined,
    phone: row.phone || undefined,
    status: row.verification_status,
    weekFrom: day(row.week_from),
    weekTo: day(row.week_to),
    eventsWeek: n(row.events_week),
    viewsWeek: n(row.views_week),
    savesWeek: n(row.saves_week),
    vouchersWeek: n(row.vouchers_week),
    savesPrevWeek: n(row.saves_prev_week),
    vouchersPrevWeek: n(row.vouchers_prev_week),
    savesTotal: n(row.saves_total),
    vouchersTotal: n(row.vouchers_total),
  };
}

/** A row of `admin_company_welcome()`. */
export type AdminWelcomeRow = {
  event_id: string;
  title: string;
  starts_on: string | Date;
  start_time: string;
  deal_title: string | null;
  deal_code: string | null;
  deal_terms: string | null;
};

export function adminWelcomeFromRow(row: AdminWelcomeRow): AdminWelcome {
  return {
    eventId: row.event_id,
    title: row.title,
    date: day(row.starts_on),
    start: String(row.start_time ?? '').slice(0, 5),
    dealTitle: row.deal_title || undefined,
    dealCode: row.deal_code || undefined,
    dealTerms: row.deal_terms || undefined,
  };
}

/** A row of `admin_team_organizers()`. */
export type AdminTeamOrganizerRow = {
  organizer_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  /** Missing before migration 20261204010000. */
  logo_url?: string | null;
  created_at: string | Date;
  events: number | string;
  upcoming_events: number | string;
  /** A company account with the organizer's e-mail; missing before migration 20261205010000. */
  account_organizer_id?: string | null;
  account_name?: string | null;
  account_email?: string | null;
};

export function adminTeamOrganizerFromRow(row: AdminTeamOrganizerRow, supabaseUrl: string): AdminTeamOrganizer {
  return {
    organizerId: row.organizer_id,
    name: row.name,
    email: row.email || undefined,
    phone: row.phone || undefined,
    address: row.address || undefined,
    logo: storageUrl(row.logo_url, supabaseUrl, 'logos') ?? null,
    createdAt: new Date(row.created_at).toISOString(),
    events: Number(row.events ?? 0),
    upcomingEvents: Number(row.upcoming_events ?? 0),
    ...(row.account_organizer_id
      ? { account: { organizerId: row.account_organizer_id, name: row.account_name ?? '', email: row.account_email ?? '' } }
      : {}),
  };
}

/** A row of `admin_beta_weeks()`. */
export type AdminBetaRow = {
  week_from: string | Date;
  week_to: string | Date;
  people_new: number;
  people_total: number;
  active: number;
  returning_people: number;
  saves: number;
  vouchers: number;
  views: number;
  events: number;
  organizers_active: number;
  companies_verified: number;
  waitlist: number;
};

export function adminBetaFromRow(row: AdminBetaRow): AdminBetaWeek {
  const n = (value: number | null | undefined) => Number(value ?? 0);
  return {
    weekFrom: day(row.week_from),
    weekTo: day(row.week_to),
    peopleNew: n(row.people_new),
    peopleTotal: n(row.people_total),
    active: n(row.active),
    returning: n(row.returning_people),
    saves: n(row.saves),
    vouchers: n(row.vouchers),
    views: n(row.views),
    events: n(row.events),
    organizersActive: n(row.organizers_active),
    companiesVerified: n(row.companies_verified),
    waitlist: n(row.waitlist),
  };
}

/** A row of `admin_reports()`. */
export type AdminReportRow = {
  id: string;
  target_type: 'event' | 'organizer';
  target_id: string;
  target_name: string;
  /** Missing before migration 20261128100000. */
  target_gone?: boolean | null;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  reporter_name: string | null;
  reporter_email: string | null;
  created_at: string;
  updated_at: string;
};

export function adminReportFromRow(row: AdminReportRow): AdminReport {
  return {
    id: row.id,
    target: row.target_type,
    targetId: row.target_id,
    targetName: row.target_name,
    targetGone: row.target_gone ?? row.target_name === '(gelöscht)',
    reason: row.reason,
    details: row.details || undefined,
    status: row.status,
    reporterName: row.reporter_name || undefined,
    reporterEmail: row.reporter_email || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
