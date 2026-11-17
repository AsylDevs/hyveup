export type SocialProvider = 'google' | 'apple';

/**
 * Which "Mit Google / Apple fortfahren" buttons the login screen shows.
 *
 * - Mock backend (demo, smoke test): both, as in the Figma design; they open the demo user.
 * - Supabase: only the providers listed in `EXPO_PUBLIC_AUTH_PROVIDERS` (e.g. "google,apple"),
 *   set once the OAuth client IDs exist. Until then none, so testers and App Review never meet a
 *   button that only says "kommt bald" (Apple guideline 2.1, incomplete features).
 * - iOS: Google only together with Apple (Apple guideline 4.8: an app that offers a third-party
 *   login must also offer Sign in with Apple).
 */
export function socialProviders(backend: 'mock' | 'supabase', enabled: string | undefined, os: string): SocialProvider[] {
  if (backend === 'mock') return ['google', 'apple'];
  const listed = new Set(
    (enabled ?? '')
      .split(',')
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean),
  );
  const providers = (['google', 'apple'] as const).filter((p) => listed.has(p));
  if (os === 'ios' && !listed.has('apple')) return providers.filter((p) => p !== 'google');
  return providers;
}
