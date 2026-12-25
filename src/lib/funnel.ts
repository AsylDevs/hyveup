import type { AdminFunnelStep, FunnelStep } from '@/api/types';

/**
 * The anonymous funnel for the beta: where people drop off between opening the app and saving an
 * event or claiming a voucher. The app counts a few fixed steps, each once per visit (a random id
 * made at every app start and kept only in memory, so nothing is stored on the device and there
 * is nothing to consent to). The backend stores step, platform and "signed in or not", never who
 * (`api.funnel.track`; on Supabase the table `app_steps`). `src/lib/track.ts` hooks it up.
 */

/** The steps in funnel order (also the order in "Verwaltung" → "Zahlen"). */
export const FUNNEL_ORDER: FunnelStep[] = [
  'app_open',
  'onboarding_done',
  'event_open',
  'event_save',
  'signup_start',
  'signup_details',
  'signup_code_sent',
  'signup_done',
  'voucher_claim',
  'event_create',
];

export const funnelLabels: Record<FunnelStep, string> = {
  app_open: 'App geöffnet',
  onboarding_done: 'Einführung abgeschlossen',
  event_open: 'Event angesehen',
  event_save: 'Event gemerkt',
  signup_start: 'Registrierung begonnen',
  signup_details: 'Daten eingegeben',
  signup_code_sent: 'Code angefordert',
  signup_done: 'Registriert',
  voucher_claim: 'Voucher gesichert',
  event_create: 'Event erstellt',
};

/**
 * Crawlers and test browsers that run the app's script (Googlebot renders pages with Chrome, link
 * checkers, Lighthouse, headless browsers) are not people, so their visits don't count. Not every
 * bot says so; these are the ones that do. Browsers driven by Playwright or Selenium are caught by
 * `navigator.webdriver` in `src/lib/track.ts`.
 */
const BOT_AGENT =
  /\bbot\b|[a-z]bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|google-inspectiontool|google-read-aloud|mediapartners|adsbot|feedfetcher|facebookexternalhit|meta-externalagent|embedly|preview|prerender|phantomjs|puppeteer|playwright|selenium|vercel|checkly|uptime|pingdom|monitor/i;

export function isBotAgent(userAgent: string | undefined | null): boolean {
  if (!userAgent) return false;
  return BOT_AGENT.test(userAgent);
}

/**
 * A visit counts as "App geöffnet" once it shows more than the legal pages: Impressum, Datenschutz
 * and Nutzungsbedingungen are linked from the landing page and from search results, and someone
 * who only reads those hasn't opened the app.
 */
export function countsAsOpen(pathname: string | undefined | null): boolean {
  if (!pathname) return true;
  return !/^\/info(\/|$)/.test(pathname);
}

/** A random visit id ("xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx"); not a secret, so Math.random is enough. */
export function newVisitId(random: () => number = Math.random): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(random() * 16) % 16;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/**
 * A tracker for one visit: each step is sent once, never throws (counting must not break the
 * app), and a failed send is not retried.
 */
export function createTracker(send: (step: FunnelStep, visit: string) => Promise<void>, visit: string = newVisitId()) {
  const sent = new Set<FunnelStep>();
  return (step: FunnelStep) => {
    if (sent.has(step) || !FUNNEL_ORDER.includes(step)) return false;
    sent.add(step);
    try {
      void send(step, visit).catch(() => undefined);
    } catch {
      // Best effort.
    }
    return true;
  };
}

/**
 * The funnel box: label, visits and the share of the visits that opened the app ("12 (40 %)").
 * Steps missing from the backend's answer count as 0; the order is always `FUNNEL_ORDER`.
 */
export function funnelRows(steps: AdminFunnelStep[]): { label: string; value: string }[] {
  const fmt = (value: number) => value.toLocaleString('de-DE');
  const visits = (step: FunnelStep) => steps.find((s) => s.step === step)?.visits ?? 0;
  const opened = visits('app_open');
  return FUNNEL_ORDER.map((step) => {
    const n = visits(step);
    const share = step !== 'app_open' && opened > 0 && n > 0 ? ` (${Math.round((n / opened) * 100)} %)` : '';
    return { label: funnelLabels[step], value: `${fmt(n)}${share}` };
  });
}
