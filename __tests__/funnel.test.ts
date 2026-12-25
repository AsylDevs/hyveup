import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import { createMockBackend, mockSteps } from '@/api/mock';
import { createSupabaseBackend } from '@/api/supabase';
import type { FunnelStep } from '@/api/types';
import { createTracker, FUNNEL_ORDER, funnelRows, newVisitId } from '@/lib/funnel';

describe('funnel helpers', () => {
  it('makes random visit ids shaped like a UUID', () => {
    const a = newVisitId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newVisitId()).not.toBe(a);
    expect(newVisitId(() => 0.999999)).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
  });

  it('sends each step once per visit and never throws', async () => {
    const send = jest.fn<(step: FunnelStep, visit: string) => Promise<void>>(() => Promise.reject(new Error('offline')));
    const track = createTracker(send, 'visit-1');
    expect(track('app_open')).toBe(true);
    expect(track('app_open')).toBe(false);
    expect(track('event_save')).toBe(true);
    expect(track('nonsense' as FunnelStep)).toBe(false);
    expect(send.mock.calls).toEqual([
      ['app_open', 'visit-1'],
      ['event_save', 'visit-1'],
    ]);
    const throwing = createTracker(() => {
      throw new Error('sync');
    });
    expect(() => throwing('app_open')).not.toThrow();
  });

  it('lists every step in order with its share of the opened apps', () => {
    const rows = funnelRows([
      { step: 'event_open', visits: 30, web: 30 },
      { step: 'app_open', visits: 1200, web: 1000 },
      { step: 'event_save', visits: 0, web: 0 },
    ]);
    expect(rows.map((r) => r.label)).toEqual([
      'App geöffnet',
      'Einführung abgeschlossen',
      'Event angesehen',
      'Event gemerkt',
      'Registrierung begonnen',
      'Daten eingegeben',
      'Code angefordert',
      'Registriert',
      'Voucher gesichert',
      'Event erstellt',
    ]);
    expect(rows[0].value).toBe('1.200');
    expect(rows[2].value).toBe('30 (3 %)');
    expect(rows[3].value).toBe('0');
    expect(funnelRows([]).every((r) => r.value === '0')).toBe(true);
  });
});

describe('funnel on the mock', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockSteps.length = 0;
  });

  it('counts steps once per visit, not for the team, and shows them only to the team', async () => {
    const api = createMockBackend();
    await api.funnel.track('app_open', 'v1', 'web');
    await api.funnel.track('app_open', 'v1', 'web');
    await api.funnel.track('event_open', 'v1', 'web');
    await api.funnel.track('app_open', 'v2', 'ios');
    await expect(api.admin.funnel(7)).rejects.toThrow();

    await api.auth.signIn('team@hyveup.de', 'secret');
    await api.funnel.track('event_save', 'v3', 'web');
    const funnel = await api.admin.funnel(7);
    expect(funnel.map((s) => s.step)).toEqual(FUNNEL_ORDER);
    expect(funnel.find((s) => s.step === 'app_open')).toEqual({ step: 'app_open', visits: 2, web: 1 });
    expect(funnel.find((s) => s.step === 'event_open')?.visits).toBe(1);
    expect(funnel.find((s) => s.step === 'event_save')?.visits).toBe(0);
  });
});

describe('funnel on Supabase', () => {
  it('sends the step anonymously and reads the counts', async () => {
    const calls: [string, unknown][] = [];
    const client = {
      rpc: async (name: string, params: unknown) => {
        calls.push([name, params]);
        if (name === 'admin_funnel') return { data: [{ step: 'app_open', visits: '5', web: '4' }], error: null };
        return { data: null, error: null };
      },
      auth: { getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'asylbekbug@gmail.com' } } }, error: null }) },
    } as unknown as SupabaseClient;
    const api = createSupabaseBackend('https://abc.supabase.co', 'key', client);
    await api.funnel.track('signup_start', 'v1', 'android');
    expect(calls[0]).toEqual(['track_app_step', { p_step: 'signup_start', p_visit: 'v1', p_platform: 'android' }]);
    expect(await api.admin.funnel(30)).toEqual([{ step: 'app_open', visits: 5, web: 4 }]);
    expect(calls[1]).toEqual(['admin_funnel', { p_days: 30 }]);

    const failing = createSupabaseBackend('https://abc.supabase.co', 'key', {
      ...client,
      rpc: async () => {
        throw new Error('offline');
      },
    } as unknown as SupabaseClient);
    await expect(failing.funnel.track('app_open', 'v1', 'web')).resolves.toBeUndefined();
  });
});

describe('funnel steps in the database', () => {
  it('the newest migration allows exactly the app’s steps, in the same order', () => {
    const dir = join(__dirname, '..', 'supabase', 'migrations');
    const newest = readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort()
      .map((f) => readFileSync(join(dir, f), 'utf8'))
      .filter((sql) => sql.includes('function public.admin_funnel'))
      .pop();
    expect(newest).toBeDefined();
    // Every list of steps in that migration (check constraint, track_app_step, admin_funnel).
    const lists = [...newest!.matchAll(/'app_open'[^)\]]*'event_create'/g)].map((m) => [...m[0].matchAll(/'([a-z_]+)'/g)].map((s) => s[1]));
    expect(lists.length).toBeGreaterThanOrEqual(3);
    for (const list of lists) expect(list).toEqual(FUNNEL_ORDER);
  });
});

describe('who counts as a visit', () => {
  const { isBotAgent, countsAsOpen } = require('@/lib/funnel') as typeof import('@/lib/funnel');

  it('leaves out crawlers that render the app', () => {
    for (const ua of [
      'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.204 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse',
      'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
      'vercel-screenshot/1.0',
    ]) {
      expect(isBotAgent(ua)).toBe(true);
    }
  });

  it('counts people, also in the Instagram browser and on uncommon phones', () => {
    for (const ua of [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 360.0.0.30.109 (iPhone15,2; iOS 18_2; de_DE; de; scale=3.00; 1179x2556)',
      'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      'Mozilla/5.0 (Linux; Android 11; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0',
      '',
    ]) {
      expect(isBotAgent(ua)).toBe(false);
    }
    expect(isBotAgent(undefined)).toBe(false);
  });

  it('opens the app only beyond the legal pages', () => {
    expect(countsAsOpen('/info/impressum')).toBe(false);
    expect(countsAsOpen('/info/datenschutz')).toBe(false);
    expect(countsAsOpen('/info')).toBe(false);
    expect(countsAsOpen('/')).toBe(true);
    expect(countsAsOpen('/karte')).toBe(true);
    expect(countsAsOpen('/event/abc')).toBe(true);
    expect(countsAsOpen('/informationen')).toBe(true);
  });
});
