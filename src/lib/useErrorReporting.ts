import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { usePathname } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { api } from '@/api';
import type { ClientError } from '@/api/types';
import { createSessionNote } from '@/lib/crashMarker';
import { cleanRoute, createReporter, toClientError } from '@/lib/errorReport';

/** The screen on show, for the reports (kept up to date by `useErrorReporting`). */
let currentRoute: string | null = null;

const platform: ClientError['platform'] = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';

/**
 * "1.0.0+abc1234": the app version and, on the web, the commit Vercel built
 * (`EXPO_PUBLIC_BUILD`, set by `scripts/vercel-build.sh`).
 */
export const appVersion = [Constants.expoConfig?.version ?? '?', process.env.EXPO_PUBLIC_BUILD].filter(Boolean).join('+');

const send = createReporter((report) => api.errors.report(report));

/**
 * iOS and Android in release builds only: notices when the previous start ended while the app was
 * on screen (a native crash or the system ending it for memory), see `src/lib/crashMarker.ts`.
 * Development reloads would look like crashes, and the web has no such crashes.
 */
const sessionNote =
  Platform.OS !== 'web' && !__DEV__ ? createSessionNote(AsyncStorage, appVersion) : null;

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
    void sessionNote?.setRoute(cleanRoute(pathname));
  }, [pathname]);

  useEffect(() => {
    if (!sessionNote) return;
    const note = sessionNote;
    void note.start().then((ended) => {
      if (!ended) return;
      const error = new Error(ended.message);
      error.stack = ended.stack;
      try {
        send(toClientError(error, { route: ended.route, platform, appVersion: ended.appVersion ?? appVersion, fatal: true }));
      } catch {
        // Reporting is best effort.
      }
    });
    const subscription = AppState.addEventListener('change', (state) => void note.setActive(state === 'active'));
    return () => subscription.remove();
  }, []);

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
      // The app ends next; the note mustn't count it again as an unexplained end.
      if (isFatal) void sessionNote?.markReported();
      previous(error, isFatal);
    });
    return () => utils.setGlobalHandler(previous);
  }, []);
}
