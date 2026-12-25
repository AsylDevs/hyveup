import { describe, expect, it } from '@jest/globals';
import fs from 'fs';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { parseRound, dispatchRequest, APPS_LIVE_DE } = require('../scripts/outreach-mail/round');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { blockedAddresses, isTum, CONFIRM_PHRASE } = require('../scripts/outreach-mail/send');

const root = path.resolve(__dirname, '..');
const round = fs.readFileSync(path.join(root, 'marketing/outreach/round-8.md'), 'utf8');
const sentLog = fs.readFileSync(path.join(root, 'marketing/outreach/sent-log.md'), 'utf8');
const mails = parseRound(round);
const firsts = mails.filter((m: { kind: string }) => m.kind === 'first');
const followUps = mails.filter((m: { kind: string }) => m.kind === 'follow-up');

type Mail = { kind: string; day: string; name: string; to: string; subject: string; body: string; variant: string; lang: string };

describe('outreach rounds 8 to 10', () => {
  it('has 47 first mails, one follow-up each and the three of round 7', () => {
    expect(firsts).toHaveLength(47);
    expect(followUps).toHaveLength(50);
    for (const m of firsts as Mail[]) expect(followUps.filter((f: Mail) => f.to === m.to)).toHaveLength(1);
  });

  it('never writes to anyone already in the sent log, to TUM or twice', () => {
    const logged = new Set((sentLog.match(/[^\s|@]+@[^\s|@]+\.[a-z]{2,}/gi) || []).map((a) => a.toLowerCase()));
    const blocked = blockedAddresses(sentLog);
    const seen = new Set();
    for (const m of firsts as Mail[]) {
      const to = m.to.toLowerCase();
      expect(logged.has(to)).toBe(false);
      expect(blocked.has(to)).toBe(false);
      expect(isTum(to)).toBe(false);
      expect(seen.has(to)).toBe(false);
      seen.add(to);
    }
  });

  it('asks for permission, signs as partner@ and promises nothing the offer rules out', () => {
    for (const m of mails as Mail[]) {
      expect(m.subject).not.toBe('');
      expect(m.body).toMatch(/(Dürfen wir|May we) .+ zeigen\?|May we show .+\?/);
      expect(m.body).toContain('partner@hyveup.de · +49 1521 0689361');
      expect(m.body).not.toMatch(/Freigetränk|Voucher|Deal|Gutschein|Gründungspartner|Nutzer(zahlen)?:|Konto in 2 Minuten/);
    }
    for (const m of firsts as Mail[]) {
      expect(m.body).toContain('https://hyveup.de/willkommen#veranstalter');
      expect(m.body.length).toBeLessThan(1500);
    }
  });

  it('alternates the one-pager designs and plans every first mail on a day', () => {
    const variants = (firsts as Mail[]).map((m) => m.variant);
    variants.forEach((v, i) => expect(v).toBe(i % 2 === 0 ? 'v1' : 'v2'));
    for (const m of firsts as Mail[]) expect(m.day).toMatch(/^(Mo|Di|Mi|Do|Fr|So) \d+\.1\.$/);
    const perDay: Record<string, number> = {};
    for (const m of firsts as Mail[]) perDay[m.day] = (perDay[m.day] || 0) + 1;
    for (const n of Object.values(perDay)) expect(n).toBeLessThanOrEqual(6);
    // Counting follow-ups too (round 7's three, without a day in their heading, go on Thu 7 Jan).
    for (const f of followUps as Mail[]) perDay[f.day || 'Do 7.1.'] = (perDay[f.day || 'Do 7.1.'] || 0) + 1;
    for (const [day, n] of Object.entries(perDay)) expect([day, n <= 6]).toEqual([day, true]);
  });

  it('builds the workflow request: attachment for first mails, none for follow-ups', () => {
    const first = firsts[0];
    const send = dispatchRequest(first, { mode: 'send' });
    expect(send.ref).toBe('main');
    expect(send.inputs).toMatchObject({ mode: 'send', to: first.to, attach_one_pager: 'true', one_pager_variant: 'v1', confirm: CONFIRM_PHRASE });
    const test = dispatchRequest(followUps.find((f: Mail) => f.to === first.to), {});
    expect(test.inputs.mode).toBe('test');
    expect(test.inputs.attach_one_pager).toBe('false');
    expect(test.inputs.subject).toBe(`Re: ${first.subject}`);
    expect(test.inputs.confirm).toBeUndefined();
    expect(dispatchRequest(first, { appsLive: true }).inputs.body).toContain(APPS_LIVE_DE);
    expect(() => dispatchRequest(first, { mode: 'live' })).toThrow('unknown mode');
  });

  it('sends the English mail with the English one-pager', () => {
    const mio = (firsts as Mail[]).find((m) => m.to === 'info@mio-home.de');
    expect(mio?.lang).toBe('en');
    expect(dispatchRequest(mio).inputs.one_pager_lang).toBe('en');
  });
});
