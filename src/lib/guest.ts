/**
 * Looking around without an account: what the login screen says when a guest taps something that
 * needs one. Apple (guideline 5.1.1) and first-time visitors both expect to see the events before
 * signing up, so only saving, vouchers, creating and Profil ask to log in.
 */
export type SignInReason = 'save' | 'voucher' | 'create' | 'profile';

const REASONS: Record<SignInReason, string> = {
  save: 'Melde dich an, um Events zu speichern und an sie erinnert zu werden.',
  voucher: 'Melde dich an, um dir den Voucher zu sichern.',
  create: 'Melde dich an, um dein Event auf hyve up zu teilen.',
  profile: 'Melde dich an, um Events zu speichern, Voucher zu sichern und eigene Events zu erstellen.',
};

/** The login screen's line under "Welcome Hyvers!"; the usual one without (or with an unknown) reason. */
export function signInSubtitle(reason: string | string[] | undefined): string {
  const key = Array.isArray(reason) ? reason[0] : reason;
  if (key && Object.prototype.hasOwnProperty.call(REASONS, key)) return REASONS[key as SignInReason];
  return 'Melde dich an und entdecke spannende Events direkt in deiner Nähe!';
}

/** Short texts for the tabs a guest can't use yet (Erstelle, Profil). */
export const GUEST_TABS = {
  create: { title: 'Erstelle dein Event', text: REASONS.create },
  profile: { title: 'Dein Profil', text: REASONS.profile },
} as const;

/**
 * Guest Profil: how many events were saved on this device (hearts in Entdecke). They move into the
 * account at login or sign-up; null when there are none.
 */
export function guestSavesText(count: number): string | null {
  if (count <= 0) return null;
  const events = count === 1 ? '1 Event' : `${count} Events`;
  return `Du hast ${events} gemerkt. Melde dich an oder registriere dich, damit sie in deinem Konto bleiben.`;
}
