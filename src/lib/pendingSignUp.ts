import type { Profile } from '@/api/types';

/**
 * A sign-up that waits for the code from the e-mail. It is saved on the device, because people
 * leave for their mail app at exactly this point and phones often reload the page (or close the
 * app) meanwhile; without the address no code can be checked or sent again.
 */
export type PendingSignUp = {
  email: string;
  /** Unknown when it comes from a login with an address that was never confirmed. */
  type?: Profile['type'];
  /** When the last code was sent (ms). */
  at: number;
};

const HOUR_MS = 3600 * 1000;
/** A start within this time opens the code screen again (a code is valid for one hour). */
export const RESUME_MS = HOUR_MS;
/** After this time the address is forgotten; logging in still leads to a new code. */
export const KEEP_MS = 24 * HOUR_MS;

/** The saved sign-up, or null when it is missing, damaged or too old. */
export function restorePending(saved: PendingSignUp | null | undefined, now = Date.now()): PendingSignUp | null {
  if (!saved?.email || typeof saved.at !== 'number') return null;
  return now - saved.at < KEEP_MS ? saved : null;
}

/** Whether a fresh start of the app should go straight back to the code screen. */
export const shouldResume = (pending: PendingSignUp | null, now = Date.now()) => !!pending && now - pending.at < RESUME_MS;
