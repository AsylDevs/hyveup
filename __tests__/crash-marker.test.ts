import { describe, expect, it } from '@jest/globals';

import { createSessionNote, parseNote, SESSION_KEY, unexpectedEnd, type Storage } from '@/lib/crashMarker';
import { toClientError } from '@/lib/errorReport';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  const storage: Storage = {
    getItem: async (key) => data[key] ?? null,
    setItem: async (key, value) => {
      data[key] = value;
    },
  };
  return { storage, data };
}

/** One app start: the note's report for the previous start and a clock to move forward. */
function appStart(storage: Storage, version = '1.0.0') {
  let time = 1_000_000;
  const now = () => time;
  const note = createSessionNote(storage, version, now);
  return { note, tick: (ms: number) => (time += ms) };
}

describe('session note', () => {
  it('reports nothing on the first start, or after the app left the screen', async () => {
    const { storage } = memoryStorage();
    const first = appStart(storage);
    expect(await first.note.start()).toBeNull();
    await first.note.setActive(false);

    const second = appStart(storage);
    expect(await second.note.start()).toBeNull();
  });

  it('reports a start that ended on screen once, with its screen and version', async () => {
    const { storage } = memoryStorage();
    const crashed = appStart(storage, '1.0.0+abc1234');
    await crashed.note.start();
    crashed.tick(42_000);
    await crashed.note.setRoute('/event/abc');
    // …and the app is gone without leaving the screen.

    const next = appStart(storage, '1.0.1');
    const report = await next.note.start();
    expect(report).toEqual({
      message: 'App unerwartet beendet (im Vordergrund, nativ oder Speicher)',
      stack: 'Erkannt beim nächsten Start; die Sitzung lief mindestens 42 s.',
      route: '/event/abc',
      appVersion: '1.0.0+abc1234',
    });

    // The new start is fine: it leaves the screen, so the one after reports nothing.
    await next.note.setActive(false);
    expect(await appStart(storage).note.start()).toBeNull();
  });

  it('tells a crash while opening apart', async () => {
    const { storage } = memoryStorage();
    await appStart(storage).note.start();
    const report = await appStart(storage).note.start();
    expect(report?.message).toBe('App unerwartet beendet (beim Start, nativ oder Speicher)');
  });

  it('counts coming back to the screen as open again', async () => {
    const { storage } = memoryStorage();
    const run = appStart(storage);
    await run.note.start();
    await run.note.setActive(false);
    await run.note.setActive(true);
    expect(await appStart(storage).note.start()).not.toBeNull();
  });

  it("doesn't count a JS crash twice that was already reported", async () => {
    const { storage } = memoryStorage();
    const run = appStart(storage);
    await run.note.start();
    await run.note.markReported();
    await run.note.setActive(true);
    expect(await appStart(storage).note.start()).toBeNull();
  });

  it("doesn't overwrite the previous note before reading it", async () => {
    const { storage } = memoryStorage();
    await appStart(storage).note.start(); // ended on screen
    const next = appStart(storage);
    void next.note.setRoute('/karte'); // the route arrives before start()
    expect(await next.note.start()).not.toBeNull();
  });

  it('never throws when the storage fails, and ignores unreadable notes', async () => {
    const broken: Storage = {
      getItem: async () => {
        throw new Error('disk');
      },
      setItem: async () => {
        throw new Error('disk');
      },
    };
    const run = appStart(broken);
    await expect(run.note.start()).resolves.toBeNull();
    await expect(run.note.setActive(false)).resolves.toBeUndefined();

    const { storage } = memoryStorage({ [SESSION_KEY]: '{not json' });
    expect(await appStart(storage).note.start()).toBeNull();
    expect(parseNote('{"state":"exploded","startedAt":1}')).toBeNull();
    expect(parseNote('{"state":"foreground"}')).toBeNull();
  });

  it('becomes an anonymous fatal report like every other error', () => {
    const ended = unexpectedEnd({ state: 'foreground', startedAt: 0, route: '/organizer/user:0b6b1c1e-2f3a-4b5c-8d9e-0f1a2b3c4d5e?x=1' }, 3_000);
    expect(ended).not.toBeNull();
    const error = new Error(ended!.message);
    error.stack = ended!.stack;
    const report = toClientError(error, { route: ended!.route, platform: 'android', appVersion: '1.0.0', fatal: true });
    expect(report).toMatchObject({
      message: 'App unerwartet beendet (beim Start, nativ oder Speicher)',
      stack: 'Erkannt beim nächsten Start; die Sitzung lief mindestens 3 s.',
      route: '/organizer/user:[Person]',
      platform: 'android',
      fatal: true,
    });
  });
});
