import type { ImageSourcePropType } from 'react-native';

import type { Profile } from '@/api/types';
import { termsVersion } from '@/content/legal';
import { eventImages, organizers as sampleOrganizers, type CategoryId, type Deal, type FeedMedia, type HyveEvent, type Organizer } from '@/data/events';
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

const bundled: Record<string, ImageSourcePropType | undefined> = {
  ...eventImages,
  'club-n': sampleOrganizers.find((o) => o.logo)?.logo,
};

/**
 * Turns a stored media URL into an image source: `bundled:<name>` for the photos that ship with the
 * app, a full URL as is, anything else as a path in the given public storage bucket.
 */
export function mediaSource(url: string | null | undefined, supabaseUrl: string, bucket = 'event-media'): ImageSourcePropType | undefined {
  if (!url) return undefined;
  if (url.startsWith('bundled:')) return bundled[url.slice('bundled:'.length)];
  if (/^https?:\/\//.test(url)) return { uri: url };
  const base = supabaseUrl.replace(/\/+$/, '');
  return { uri: `${base}/storage/v1/object/public/${bucket}/${url.replace(/^\/+/, '')}` };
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
    organizer: organizerFromCard(row, supabaseUrl),
    images: images.length ? images : [eventImages.workshop],
    ...(feed ? { feed } : {}),
    likes: row.likes_count,
    ...(row.created_by ? { createdBy: row.created_by } : {}),
    popular: row.is_popular,
    eventOfTheDay: row.is_event_of_the_day,
  };
}

export function profileFromRows(row: ProfileRow, email: string, organizer?: OrganizerRow | null): Profile {
  const company = row.account_type === 'company';
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    username: row.username ?? '',
    bio: row.bio,
    city: row.city,
    email,
    type: row.account_type,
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
