import type { CategoryId, Deal, FeedMedia, HyveEvent, Organizer } from '@/data/events';
import type { Filters } from '@/lib/filters';
import type { VideoMimeType } from '@/lib/upload';

/**
 * The app talks to its backend only through these interfaces. `src/api/mock.ts` implements them
 * with the sample data; a Supabase implementation plugs in behind the same contract.
 */

export type AccountType = 'user' | 'company';

export type Profile = {
  /** Account id (Supabase auth user id; a demo id in the mock). */
  id: string;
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
  /** Company accounts: the organizer their events are published under. */
  organizerId?: string;
  /**
   * Profile picture (people) or the organizer's logo (companies): a URL, a `data:` URI or
   * `bundled:<name>`; show it with `photoSource`. Null or missing: initials instead.
   */
  photo?: string | null;
  /** The hyve up team: sees "Verwaltung" in Profil (companies, reports, numbers). */
  admin?: boolean;
};

/** A new profile picture or logo, already cropped square and scaled down (`preparePhoto`). */
export type NewPhoto = { uri: string; data: string };

export type SignUpInput = {
  email: string;
  password: string;
  type: AccountType;
  firstName?: string;
  lastName?: string;
  username?: string;
  /** TT.MM.JJJJ as typed. */
  birthday?: string;
  orgName?: string;
  phone?: string;
  address?: string;
  city?: string;
};

/** A new "Feed" item picked in Erstelle, ready for upload. */
export type NewFeedMedia =
  /** A picture, scaled down and re-encoded like the cover (`data` is base64 JPEG). */
  | { kind: 'image'; uri: string; data: string }
  /** A short video, uploaded as picked (checked with `checkVideo`). */
  | { kind: 'video'; uri: string; mimeType: VideoMimeType };

export type NewEventInput = Omit<HyveEvent, 'id' | 'organizer' | 'likes' | 'images' | 'feed' | 'popular' | 'eventOfTheDay' | 'createdBy'> & {
  /** Local file or remote URL of the cover image; the default photo when missing. */
  coverUri?: string | null;
  /**
   * The cover photo as base64 JPEG, already scaled down (`prepareCover`). Backends that store files
   * upload it; without it a remote `coverUri` is linked as is.
   */
  coverData?: string | null;
  /** The "Feed" picture or video: a new one replaces the old, null removes it, missing keeps it. */
  feed?: NewFeedMedia | null;
  /**
   * Only for `create`: the id of an own event this one copies ("Als neues Event kopieren"). Its
   * cover comes along unless `coverData`/`coverUri` is given, its feed item unless `feed` is given
   * (null: none). Uploaded files are copied, so deleting either event leaves the other intact.
   */
  copyMediaFrom?: string;
  /**
   * Only for `create` by the hyve up team: publish under this organizer without an account
   * (`AdminApi.createOrganizer`). A copy of such an event stays under the same organizer.
   */
  organizerId?: string;
};

export type MapBounds = { north: number; south: number; east: number; west: number };

export type EventQuery = {
  filters?: Filters;
  bounds?: MapBounds;
  organizerId?: string;
};

/** Numbers for an own event: how often it was saved (liked) and how many vouchers were claimed. */
/** Saves and claimed vouchers of an own event, in total and in the last 7 days. */
export type EventStats = {
  eventId: string;
  saves: number;
  vouchers: number;
  savesWeek: number;
  vouchersWeek: number;
  /** How often the event page was opened (never the organizer's own views). */
  views: number;
  viewsWeek: number;
};

export type DealClaim = { eventId: string; code: string; claimedAt: string };

/** Why something is reported ("Melden"). Labels in `src/lib/reports.ts`. */
export type ReportReason = 'misleading' | 'offensive' | 'scam' | 'illegal' | 'minors' | 'other';

export type ReportInput = {
  target: 'event' | 'organizer';
  /** Event id or organizer id (as in `HyveEvent.organizer.id`). */
  id: string;
  reason: ReportReason;
  details?: string;
};

/** What a person hid ("Event für mich ausblenden") and which organizers they blocked, by id. */
export type HiddenList = { events: string[]; organizers: string[] };

/** A message the screens can show as is (German). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: 'invalid_credentials' | 'email_not_confirmed' | 'invalid_code' | 'email_taken' | 'not_signed_in' | 'not_allowed' | 'network' | 'unknown' = 'unknown',
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Text for an error from the backend, ready to show on screen. */
export function messageOf(error: unknown) {
  if (error instanceof ApiError) return error.message;
  return 'Etwas ist schiefgelaufen. Bitte versuche es noch einmal.';
}

export interface AuthApi {
  /** The signed-in profile restored from the saved session, or null. */
  currentProfile(): Promise<Profile | null>;
  signIn(email: string, password: string): Promise<Profile>;
  signInWithProvider(provider: 'google' | 'apple'): Promise<Profile>;
  /** Creates the account and e-mails the 6-digit confirmation code. */
  signUp(input: SignUpInput): Promise<void>;
  resendSignUpCode(email: string): Promise<void>;
  /** Checks the confirmation code and signs the person in. */
  verifySignUp(email: string, code: string): Promise<Profile>;
  /** E-mails a 6-digit code for a new password. */
  requestPasswordReset(email: string): Promise<void>;
  verifyPasswordReset(email: string, code: string): Promise<void>;
  /** Sets the new password after a verified reset code. */
  setNewPassword(password: string): Promise<void>;
  updateProfile(patch: Partial<Omit<Profile, 'id' | 'type' | 'photo'>>): Promise<Profile>;
  /**
   * Sets the profile picture (people) or the organizer's logo (companies); null removes it. The
   * old file is deleted. Returns the updated profile.
   */
  setPhoto(photo: NewPhoto | null): Promise<Profile>;
  signOut(): Promise<void>;
  /**
   * Deletes the signed-in account for good: profile, organizer, own events, likes, vouchers and
   * uploaded files. Signs out afterwards.
   */
  deleteAccount(): Promise<void>;
}

export interface EventsApi {
  list(query?: EventQuery): Promise<HyveEvent[]>;
  get(id: string): Promise<HyveEvent | null>;
  create(input: NewEventInput): Promise<HyveEvent>;
  /**
   * Changes an own event. Without `coverData`/`coverUri` the cover stays as it is, without `feed` the
   * feed item too (null removes it); without `deal` the voucher is removed (with the claims of it).
   */
  update(id: string, input: NewEventInput): Promise<HyveEvent>;
  /** Deletes an own event with its photos, deal and vouchers. */
  remove(id: string): Promise<void>;
  /**
   * Views, saves and claimed vouchers of the signed-in person's own events (for companies: every
   * event under their organizer). Counts only, never who. Empty when signed out.
   */
  stats(): Promise<EventStats[]>;
  /**
   * Counts one view of an event page (anonymous; the organizer's own views don't count). Never
   * throws: a failed count must not disturb the page.
   */
  viewed(id: string): Promise<void>;
}

export interface OrganizersApi {
  get(id: string): Promise<Organizer | null>;
}

export interface LikesApi {
  /** Ids of the events the signed-in person likes. */
  list(): Promise<string[]>;
  set(eventId: string, liked: boolean): Promise<void>;
}

export interface DealsApi {
  /** Claims the voucher of an event once per person; returns the code to show at the venue. */
  claim(eventId: string): Promise<DealClaim>;
  claims(): Promise<DealClaim[]>;
}

export interface ReportsApi {
  /** Sends a report to the hyve up team. Needs a signed-in person. */
  send(input: ReportInput): Promise<void>;
}

export interface HiddenApi {
  /** Hidden events and blocked organizers of the signed-in person; empty when signed out. */
  list(): Promise<HiddenList>;
  /**
   * Hides an event (`target: 'event'`) or blocks an organizer (`'organizer'`, an id as in
   * `HyveEvent.organizer.id`) for the signed-in person, or undoes it. Doing it twice is fine.
   */
  set(target: 'event' | 'organizer', id: string, hidden: boolean): Promise<void>;
}

/** An error the app met (a crashed screen, an uncaught script error), scrubbed of personal data. */
export type ClientError = {
  message: string;
  stack?: string;
  /** The screen's path without query string, e.g. "/event/<id>". */
  route?: string;
  platform: 'web' | 'ios' | 'android';
  /** App version and build, e.g. "1.0.0+abc1234". */
  appVersion?: string;
  /** True when the error crashed a screen (the error screen was shown). */
  fatal: boolean;
};

export interface ErrorsApi {
  /** Sends an anonymous error report to the hyve up team. Never throws; drops it when that fails. */
  report(error: ClientError): Promise<void>;
}

/** A step of the anonymous funnel (`src/lib/funnel.ts`), counted once per visit. */
export type FunnelStep =
  | 'app_open'
  | 'onboarding_done'
  | 'event_open'
  | 'event_save'
  | 'signup_start'
  | 'signup_details'
  | 'signup_code_sent'
  | 'signup_done'
  | 'voucher_claim'
  | 'event_create';

export interface FunnelApi {
  /**
   * Counts one step of this visit (a random id made at each app start, kept only in memory).
   * Anonymous, never throws; the team's own accounts are not counted.
   */
  track(step: FunnelStep, visit: string, platform: ClientError['platform']): Promise<void>;
}

/** How many visits reached a step in the last days ("Verwaltung" → "Zahlen"). */
export type AdminFunnelStep = { step: FunnelStep; visits: number; web: number };

export type VerificationStatus = 'pending' | 'verified' | 'rejected';
export type ReportStatus = 'open' | 'resolved' | 'rejected';

/** The week's numbers for the team (counts only). */
export type AdminNumbers = {
  people: number;
  peopleWeek: number;
  companies: number;
  companiesPending: number;
  /** Upcoming events posted by real accounts (not the samples). */
  eventsUpcoming: number;
  savesWeek: number;
  vouchersWeek: number;
  viewsWeek: number;
  /** Confirmed waitlist entries. */
  waitlist: number;
  reportsOpen: number;
  /** App errors in the last 24 hours. */
  errorsDay: number;
};

/** A company account as the team sees it in "Verwaltung". */
export type AdminCompany = {
  organizerId: string;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  status: VerificationStatus;
  /** ISO time of the sign-up. */
  createdAt: string;
  events: number;
  upcomingEvents: number;
};

/** A partner's numbers for one Monday-to-Sunday week (the Monday numbers mail, "Verwaltung" → "Partner"). */
export type AdminPartnerWeek = {
  organizerId: string;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  status: VerificationStatus;
  /** Monday and Sunday of the week, "YYYY-MM-DD" (German time). */
  weekFrom: string;
  weekTo: string;
  eventsWeek: number;
  viewsWeek: number;
  savesWeek: number;
  vouchersWeek: number;
  /** The week before, for the "two weeks of zeros" rule. */
  savesPrevWeek: number;
  vouchersPrevWeek: number;
  /** All-time, as the organizer sees them on its own profile. */
  savesTotal: number;
  vouchersTotal: number;
};

/** An organizer without an account whose events the team enters ("Verwaltung" → "Veranstalter"). */
export type AdminTeamOrganizer = {
  organizerId: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  /** Its logo like `Profile.photo` (show with `photoSource`); null or missing: initials. */
  logo?: string | null;
  /** ISO time it was added. */
  createdAt: string;
  events: number;
  upcomingEvents: number;
  /**
   * A company account that signed up with this organizer's e-mail address (confirmed): time to
   * hand the organizer over to it (`AdminApi.handOverOrganizer`).
   */
  account?: { organizerId: string; name: string; email: string };
};

/**
 * An event read from an organizer's web page ("Von Website übernehmen", `AdminApi.importEvent`):
 * whatever the page says, for the form to fill in. `partial` when the page had no schema.org event
 * data, only its title and description; `cancelled` when it says the event is cancelled.
 */
export type EventDraft = {
  title: string;
  description: string;
  /** "2026-12-19", in München. */
  date: string | null;
  /** "22:00" */
  start: string | null;
  end: string | null;
  venue: string;
  address: string;
  prices: { label: string; amount: number }[];
  website: string;
  category: CategoryId | null;
  cancelled: boolean;
  partial: boolean;
  /** The page's picture (schema.org `image` or `og:image`), as a link; taken over only on request. */
  image?: string | null;
  /**
   * A calendar page with several upcoming events: all of them in date order (this draft is one of
   * them), for the team to pick another.
   */
  choices?: EventDraft[];
};

export type NewTeamOrganizer = { name: string; email?: string; phone?: string; address?: string };

/** What the welcome mail to a new partner names: its next event (or latest) and the deal code. */
export type AdminWelcome = {
  eventId: string;
  title: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:MM" */
  start: string;
  dealTitle?: string;
  dealCode?: string;
  dealTerms?: string;
};

/** One week of the beta scorecard (Monday to Sunday, German time; team accounts left out). */
export type AdminBetaWeek = {
  weekFrom: string;
  weekTo: string;
  peopleNew: number;
  peopleTotal: number;
  /** People who saved an event or claimed a voucher that week (the north-star number). */
  active: number;
  /** Of them, people who had already been active in an earlier week. */
  returning: number;
  saves: number;
  vouchers: number;
  views: number;
  /** Real events (not the samples) taking place that week, and how many organizers they come from. */
  events: number;
  organizersActive: number;
  /** Verified company accounts and confirmed waitlist entries up to the end of the week. */
  companiesVerified: number;
  waitlist: number;
};

/** A report ("Melden") as the team sees it in "Verwaltung". */
export type AdminReport = {
  id: string;
  target: 'event' | 'organizer';
  targetId: string;
  /** The event's title or the organizer's name (a removed event keeps its title; otherwise "(gelöscht)" once it is gone). */
  targetName: string;
  /** The reported event or organizer no longer exists. */
  targetGone: boolean;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  reporterName?: string;
  /** To answer the reporter; missing once they deleted their account. */
  reporterEmail?: string;
  createdAt: string;
  updatedAt: string;
};

/** Only for the hyve up team (`Profile.admin`); everyone else gets an ApiError "not_allowed". */
export interface AdminApi {
  numbers(): Promise<AdminNumbers>;
  /** Company accounts, waiting ones first, then newest first. */
  companies(): Promise<AdminCompany[]>;
  /** Sets the purple check (verified), refuses it (rejected) or puts the company back to waiting. */
  setVerification(organizerId: string, status: VerificationStatus): Promise<void>;
  /** Open reports (oldest first), or with `open: false` the last 50 decided ones (newest first). */
  reports(open: boolean): Promise<AdminReport[]>;
  /** Decides a report: resolved (removed or changed), rejected (stays) or open again. */
  setReportStatus(id: string, status: ReportStatus): Promise<void>;
  /**
   * Takes a reported event down: deletes it with its photos, deal and vouchers and marks every
   * open report on it as resolved ("Entfernt").
   */
  removeEvent(eventId: string): Promise<void>;
  /**
   * Each company account's numbers (not the rejected ones) for the running week (`weeksBack` 0) or
   * an earlier one (1 = last week, the Monday mail).
   */
  partnerNumbers(weeksBack: number): Promise<AdminPartnerWeek[]>;
  /** The beta scorecard for the last `weeks` weeks up to the running one (1–26), newest first. */
  betaWeeks(weeks: number): Promise<AdminBetaWeek[]>;
  /** The company's next event (or latest) with its deal code, for the welcome mail; null without events. */
  welcome(organizerId: string): Promise<AdminWelcome | null>;
  /** Visits per funnel step in the last `days` days (1–90), every step in funnel order. */
  funnel(days: number): Promise<AdminFunnelStep[]>;
  /** Organizers without an account that the team posts for, newest first. */
  teamOrganizers(): Promise<AdminTeamOrganizer[]>;
  /** Adds such an organizer (verified, the team has its permission); returns its id. */
  createOrganizer(input: NewTeamOrganizer): Promise<string>;
  /** Corrects such an organizer's details (empty optional fields are cleared); its events show the new name. */
  updateOrganizer(organizerId: string, input: NewTeamOrganizer): Promise<void>;
  /**
   * Sets such an organizer's logo (already cropped square, `preparePhoto`); null removes it. Its
   * events and profile show it at once. Returns the new logo like `AdminTeamOrganizer.logo`.
   */
  setOrganizerLogo(organizerId: string, photo: NewPhoto | null): Promise<string | null>;
  /**
   * Hands such an organizer over to the company account with this (confirmed) login e-mail: the
   * organizer keeps its id and becomes the company's (verified), the company's events move under
   * it, and the events the team entered become the company's own; the team can no longer change
   * them. Refused (German message) when there is no such company account.
   */
  handOverOrganizer(organizerId: string, email: string): Promise<void>;
  /**
   * Reads an organizer's event page (schema.org event data, else its link preview) for the
   * "Event eintragen" form; saves nothing. Refused (German message) for pages that can't be read.
   */
  importEvent(url: string): Promise<EventDraft>;
  /**
   * Team only: downloads a draft's `image` (only once the organizer allowed pictures) and returns
   * something the form can show and upload as the cover (a `data:` URL on the web, a cache file in
   * the apps).
   */
  importImage(url: string): Promise<string>;
}

export type Backend = {
  kind: 'mock' | 'supabase';
  auth: AuthApi;
  events: EventsApi;
  organizers: OrganizersApi;
  likes: LikesApi;
  deals: DealsApi;
  reports: ReportsApi;
  hidden: HiddenApi;
  errors: ErrorsApi;
  funnel: FunnelApi;
  admin: AdminApi;
};

export type { CategoryId, Deal, FeedMedia, HyveEvent, Organizer };
