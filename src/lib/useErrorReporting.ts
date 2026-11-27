import Constants from 'expo-constants';
import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { api } from '@/api';
import type { ClientError } from '@/api/types';
import { createReporter, toClientError } from '@/lib/errorReport';

/** The screen on show, for the reports (kept up to date by `useErrorReporting`). */
let currentRoute: string | null = null;

const platform: ClientError['platform'] = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';

/**
 * "1.0.0+abc1234": the app version and, on the web, the commit Vercel built
 * (`EXPO_PUBLIC_BUILD`, set by `scripts/vercel-build.sh`).
 */
export const appVersion = [Constants.expoConfig?.version ?? '?', process.env.EXPO_PUBLIC_BUILD].filter(Boolean).join('+');

const send = createReporter((report) => api.errors.report(report));

/** Reports one error (a crashed screen with `fatal`). Safe to call anywhere; never throws. */
export function reportError(error: unknown, fatal = false) {
  try {
    send(toClientError(error, { route: currentRoute, platform, appVersion, fatal }));
  } catch {
    // Reporting is best effort.
  }
}

type GlobalHandler = (error: unknown, isFatal?: boolean) => void;
type ErrorUtilsType = { getGlobalHandler(): GlobalHandler; setGlobalHandler(handler: GlobalHandler): void };

/**
 * Sends uncaught errors to the backend: script errors and rejected promises in the browser, the
 * global JS error handler on iOS and Android (the previous handler still runs). Crashed screens
 * are reported by the root layout's `ErrorBoundary`. Call once, in the root layout.
 */
export function useErrorReporting() {
  const pathname = usePathname();
  useEffect(() => {
    currentRoute = pathname;
  }, [pathname]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return;
      const onError = (event: ErrorEvent) => reportError(event.error ?? event.message);
      const onRejection = (event: PromiseRejectionEvent) => reportError(event.reason);
      window.addEventListener('error', onError);
      window.addEventListener('unhandledrejection', onRejection);
      return () => {
        window.removeEventListener('error', onError);
        window.removeEventListener('unhandledrejection', onRejection);
      };
    }
    const utils = (globalThis as { ErrorUtils?: ErrorUtilsType }).ErrorUtils;
    if (!utils) return;
    const previous = utils.getGlobalHandler();
    utils.setGlobalHandler((error, isFatal) => {
      reportError(error, !!isFatal);
      previous(error, isFatal);
    });
    return () => utils.setGlobalHandler(previous);
  }, []);
}
