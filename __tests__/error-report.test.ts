import { describe, expect, it, jest } from '@jest/globals';

import type { ClientError } from '@/api/types';
import { cleanRoute, createReporter, describeError, isNoise, scrub, toClientError } from '@/lib/errorReport';

describe('scrub', () => {
  it('removes e-mail addresses, codes, phone numbers, tokens and account ids', () => {
    const text = scrub(
      'No user mia.test@example.com, code 123456, Tel 015210689361, key sb_secret_AbCdEfGhIjKlMnOpQrStUvWxYz012345, /organizer/user:0b6b1c1e-2f3a-4b5c-8d9e-0f1a2b3c4d5e',
    );
    expect(text).not.toMatch(/example\.com|123456|015210689361|AbCdEf|0b6b1c1e/);
    expect(text).toContain('[E-Mail]');
    expect(text).toContain('[Zahl]');
    expect(text).toContain('[Token]');
    expect(text).toContain('user:[Person]');
  });

  it('keeps event ids and line:column numbers, which help to find the bug', () => {
    const id = '860684ef-8681-b3b8-9e0f-07721fee2eab';
    expect(scrub(`at render (entry.js:1:52310) /event/${id}`)).toBe(`at render (entry.js:1:52310) /event/${id}`);
  });
});

describe('cleanRoute', () => {
  it('drops query strings and hashes', () => {
    expect(cleanRoute('/login?reason=save&back=1')).toBe('/login');
    expect(cleanRoute('/info/datenschutz#7')).toBe('/info/datenschutz');
    expect(cleanRoute(null)).toBeUndefined();
  });
});

describe('describeError', () => {
  it('reads errors, strings and other values', () => {
    expect(describeError(new TypeError('x is undefined')).message).toBe('TypeError: x is undefined');
    expect(describeError(new Error('boom'))).toMatchObject({ message: 'boom' });
    expect(describeError('kaputt')).toEqual({ message: 'kaputt' });
    expect(describeError({ code: 42 })).toEqual({ message: '{"code":42}' });
  });
});

describe('toClientError', () => {
  it('builds a scrubbed report within the database limits', () => {
    const error = new Error(`${'Fehler '.repeat(100)} lea@example.com`);
    const report = toClientError(error, { route: '/event/abc?x=1', platform: 'ios', appVersion: '1.0.0+abc1234', fatal: true });
    expect(report.message.length).toBe(500);
    expect(report.stack?.length).toBeLessThanOrEqual(4000);
    expect(report).toMatchObject({ route: '/event/abc', platform: 'ios', appVersion: '1.0.0+abc1234', fatal: true });
  });
});

describe('createReporter', () => {
  const report = (message: string, stack?: string): ClientError => ({ message, stack, platform: 'web', fatal: false });

  it('sends each error once and at most a few per app start', () => {
    const send = jest.fn(async (_r: ClientError) => {});
    const reporter = createReporter(send, 3);
    expect(reporter(report('A'))).toBe(true);
    expect(reporter(report('A'))).toBe(false);
    reporter(report('B'));
    reporter(report('C'));
    expect(reporter(report('D'))).toBe(false);
    expect(send.mock.calls.map(([r]) => r.message)).toEqual(['A', 'B', 'C']);
  });

  it('skips lost connections and browser-extension noise, and never throws', () => {
    expect(isNoise(report('TypeError: Failed to fetch'))).toBe(true);
    expect(isNoise(report('Script error.'))).toBe(true);
    expect(isNoise(report('boom', 'at x (chrome-extension://abc/content.js:1:2)'))).toBe(true);
    expect(isNoise(report('TypeError: x is undefined'))).toBe(false);
    const reporter = createReporter(() => Promise.reject(new Error('offline')));
    expect(() => reporter(report('E'))).not.toThrow();
    const throwing = createReporter(() => {
      throw new Error('sync');
    });
    expect(() => throwing(report('F'))).not.toThrow();
  });
});
