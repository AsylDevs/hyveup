import { Platform } from 'react-native';

import { api } from '@/api';
import type { ClientError, FunnelStep } from '@/api/types';
import { createTracker, isBotAgent } from '@/lib/funnel';

const platform: ClientError['platform'] = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';

// One visit per app start: the id lives only in memory, so a new start is a new visit.
const send = createTracker((step, visit) => api.funnel.track(step, visit, platform));

// Browsers driven by a test (the smoke test, the daily live check on hyveup.de, crawlers built on
// Playwright or Selenium) say so in `navigator.webdriver`; crawlers that render pages (Googlebot,
// Lighthouse, link checkers) in their user agent. They are not people, so they don't count.
const automated =
  Platform.OS === 'web' &&
  typeof navigator !== 'undefined' &&
  ((navigator as { webdriver?: boolean }).webdriver === true || isBotAgent(navigator.userAgent));

/** Counts one funnel step of this visit (anonymous, once per visit). Safe anywhere; never throws. */
export function track(step: FunnelStep) {
  if (automated) return;
  try {
    send(step);
  } catch {
    // Counting is best effort.
  }
}
