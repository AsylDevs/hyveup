/**
 * Notices native crashes on iOS and Android without a crash SDK (pure part; `useErrorReporting`
 * hooks it up). A crash in native code, or the system ending the app for using too much memory,
 * happens outside JavaScript, so no error handler sees it. Instead the app keeps a small note on
 * the device while it runs: "open on screen" while in the foreground, "in the background" once
 * it leaves the screen. If the next start finds "open on screen", the app ended while people were
 * using it, which a person never does on purpose (closing it from the app switcher goes through
 * the background first). That start then sends one anonymous report with the screen and version
 * of the session that ended. A JS crash that was already reported is marked, so it isn't counted
 * twice.
 */

export const SESSION_KEY = 'hyveup-session';

/** Sessions shorter than this ended "beim Start" (most likely a crash while opening). */
export const STARTUP_MS = 10_000;

export type SessionState = 'foreground' | 'background' | 'reported';

export type SessionNote = {
  state: SessionState;
  /** Path of the screen on show (no query string). */
  route?: string;
  appVersion?: string;
  /** When this app start began (ms since 1970). */
  startedAt: number;
};

export type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

/** Reads a saved note; anything unreadable counts as no note. */
export function parseNote(raw: string | null): SessionNote | null {
  if (!raw) return null;
  try {
    const note = JSON.parse(raw) as Partial<SessionNote>;
    if (note.state !== 'foreground' && note.state !== 'background' && note.state !== 'reported') return null;
    if (typeof note.startedAt !== 'number') return null;
    return {
      state: note.state,
      route: typeof note.route === 'string' ? note.route : undefined,
      appVersion: typeof note.appVersion === 'string' ? note.appVersion : undefined,
      startedAt: note.startedAt,
    };
  } catch {
    return null;
  }
}

export type UnexpectedEnd = { message: string; stack: string; route?: string; appVersion?: string };

/**
 * The report for the previous session, or null when it ended normally. `lastSeen` is when the
 * note was last written (the session's length is between start and that moment).
 */
export function unexpectedEnd(previous: SessionNote | null, lastSeen?: number): UnexpectedEnd | null {
  if (!previous || previous.state !== 'foreground') return null;
  const length = lastSeen !== undefined ? Math.max(0, lastSeen - previous.startedAt) : undefined;
  const early = length !== undefined && length < STARTUP_MS;
  return {
    message: early
      ? 'App unerwartet beendet (beim Start, nativ oder Speicher)'
      : 'App unerwartet beendet (im Vordergrund, nativ oder Speicher)',
    stack:
      length === undefined
        ? 'Erkannt beim nächsten Start; Dauer der Sitzung unbekannt.'
        : `Erkannt beim nächsten Start; die Sitzung lief mindestens ${Math.round(length / 1000)} s.`,
    route: previous.route,
    appVersion: previous.appVersion,
  };
}

type Saved = SessionNote & { lastSeen?: number };

/**
 * Keeps the note for this app start. `start()` returns the report for the previous session (or
 * null) and marks this one as open on screen; the other methods update the note. Every storage
 * error is swallowed: the note is best effort and must never break the app.
 */
export function createSessionNote(storage: Storage, appVersion: string, now: () => number = Date.now) {
  let note: SessionNote = { state: 'foreground', appVersion, startedAt: now() };
  // Nothing is written before `start()` has read the previous session's note.
  let readDone: () => void = () => undefined;
  let writing: Promise<void> = new Promise<void>((resolve) => {
    readDone = resolve;
  });

  const save = () => {
    const saved: Saved = { ...note, lastSeen: now() };
    writing = writing
      .then(() => storage.setItem(SESSION_KEY, JSON.stringify(saved)))
      .catch(() => undefined);
    return writing;
  };

  return {
    async start(): Promise<UnexpectedEnd | null> {
      let report: UnexpectedEnd | null = null;
      try {
        const raw = await storage.getItem(SESSION_KEY);
        const previous = parseNote(raw);
        let lastSeen: number | undefined;
        try {
          const value = raw ? (JSON.parse(raw) as Saved).lastSeen : undefined;
          lastSeen = typeof value === 'number' ? value : undefined;
        } catch {
          lastSeen = undefined;
        }
        report = unexpectedEnd(previous, lastSeen);
      } catch {
        report = null;
      }
      readDone();
      await save();
      return report;
    },
    /** The app is on screen (true) or left it (false: background, app switcher, lock screen). */
    setActive(active: boolean) {
      if (note.state === 'reported') return writing;
      const state: SessionState = active ? 'foreground' : 'background';
      if (note.state === state) return writing;
      note = { ...note, state };
      return save();
    },
    setRoute(route: string | undefined) {
      if (note.route === route) return writing;
      note = { ...note, route };
      return save();
    },
    /** A fatal JS error was reported already; the end that follows isn't reported again. */
    markReported() {
      note = { ...note, state: 'reported' };
      return save();
    },
  };
}
