import type { ClientError } from '@/api/types';

/**
 * Error reports from the app (pure part; `src/lib/useErrorReporting.ts` hooks it up). A crash on a
 * screen or an uncaught script error becomes a short, anonymous report for the backend
 * (`api.errors.report`; on Supabase the table `client_errors`). Nothing that identifies a person
 * goes along: e-mail addresses, long numbers (codes, phone numbers) and tokens are removed, query
 * strings dropped from the path.
 */

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// Five digits or more (codes, phone numbers), but not line and column numbers ("entry.js:1:52310").
// Inside words (event ids, hashes) they stay too.
const LONG_NUMBER = /(^|[^\w:-])(\d{5,})(?![\w-])/g;
// JWTs and other long random strings (API keys, session tokens); event ids (UUIDs) stay.
const TOKEN = /\b(?:eyJ[\w-]+\.[\w-]+\.[\w-]+|[A-Za-z0-9_-]{32,})\b/g;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// A person's own organizer page ("/organizer/user:<account id>") names the account.
const PERSON = /user:[0-9a-z-]+/gi;

/** Removes personal data and secrets from an error text. */
export function scrub(text: string): string {
  return text
    .replace(EMAIL, '[E-Mail]')
    .replace(PERSON, 'user:[Person]')
    .replace(TOKEN, (match) => (UUID.test(match) ? match : '[Token]'))
    .replace(LONG_NUMBER, (_match, before: string) => `${before}[Zahl]`);
}

/** The path without query string or hash ("/event/abc?x=1" → "/event/abc"). */
export function cleanRoute(route: string | null | undefined): string | undefined {
  if (!route) return undefined;
  const path = route.split(/[?#]/)[0];
  return path ? scrub(path).slice(0, 200) : undefined;
}

/** Message and stack of anything thrown (errors, strings, rejected values). */
export function describeError(error: unknown): { message: string; stack?: string } {
  if (error instanceof Error) {
    const message = `${error.name && error.name !== 'Error' ? `${error.name}: ` : ''}${error.message || 'Fehler ohne Text'}`;
    return { message, stack: error.stack };
  }
  if (typeof error === 'string') return { message: error || 'Fehler ohne Text' };
  try {
    return { message: JSON.stringify(error) ?? String(error) };
  } catch {
    return { message: String(error) };
  }
}

export type ErrorContext = {
  route?: string | null;
  platform: ClientError['platform'];
  appVersion?: string;
  fatal?: boolean;
};

/** Builds the report the backend stores, scrubbed and cut to the database's limits. */
export function toClientError(error: unknown, context: ErrorContext): ClientError {
  const { message, stack } = describeError(error);
  return {
    message: scrub(message).slice(0, 500),
    stack: stack ? scrub(stack).slice(0, 4000) : undefined,
    route: cleanRoute(context.route),
    platform: context.platform,
    appVersion: context.appVersion?.slice(0, 40),
    fatal: !!context.fatal,
  };
}

/** Errors that are not bugs of the app: lost connections, browser extensions, cancelled loads. */
const NOISE = [
  /network request failed/i,
  /failed to fetch/i,
  /load failed/i,
  /networkerror/i,
  /^script error\.?$/im,
  /resizeobserver loop/i,
  /aborterror/i,
  /chrome-extension:|moz-extension:|safari-extension:/i,
];

export function isNoise(report: Pick<ClientError, 'message' | 'stack'>): boolean {
  const text = `${report.message}\n${report.stack ?? ''}`;
  return NOISE.some((pattern) => pattern.test(text));
}

/**
 * A reporter that sends each different error once per app start, at most `max` in all, and never
 * throws: an error report must not cause the next error.
 */
export function createReporter(send: (report: ClientError) => Promise<void>, max = 10) {
  const seen = new Set<string>();
  return (report: ClientError) => {
    if (isNoise(report)) return false;
    const key = `${report.message}\n${report.stack?.split('\n')[1] ?? ''}`;
    if (seen.has(key) || seen.size >= max) return false;
    seen.add(key);
    try {
      void send(report).catch(() => undefined);
    } catch {
      // Ignore: reporting is best effort.
    }
    return true;
  };
}
