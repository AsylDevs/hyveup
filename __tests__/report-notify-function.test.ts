import { describe, expect, it } from '@jest/globals';

import { reportReasons } from '@/lib/reports';

import {
  BATCH,
  REASON_LABELS,
  answerTemplates,
  defaultAllowedOrigin,
  handle,
  reportMail,
  type Deps,
  type Mail,
  type PendingReport,
} from '../supabase/functions/report-notify/handler';

const report = (overrides: Partial<PendingReport> = {}): PendingReport => ({
  id: '11111111-2222-4333-8444-555555555555',
  target_type: 'event',
  target_id: '860684ef-8681-b3b8-9e0f-07721fee2eab',
  target_name: 'The Party',
  reason: 'scam',
  details: 'Ticketlink führt auf <eine> fremde Seite.',
  reporter_name: 'Ben Kraus',
  reporter_email: 'ben@example.com',
  created_at: '2026-10-26T01:30:00Z',
  ...overrides,
});

function setup(pending: PendingReport[] = [report()], options: { failFor?: string[]; claimFails?: boolean } = {}) {
  const mails: Mail[] = [];
  const released: string[][] = [];
  const limits: number[] = [];
  const deps: Deps = {
    claim: async (limit) => {
      limits.push(limit);
      if (options.claimFails) throw new Error('db down');
      return pending;
    },
    release: async (ids) => {
      released.push(ids);
    },
    sendMail: async (mail) => {
      if (options.failFor?.some((name) => mail.subject.includes(name))) throw new Error('smtp down');
      mails.push(mail);
    },
    to: ['owner@example.com'],
    appUrl: 'https://hyveup.de',
    dashboardUrl: 'https://supabase.com/dashboard/project/abc/editor',
    isAllowedOrigin: defaultAllowedOrigin,
  };
  return { deps, mails, released, limits };
}

const post = (origin: string | null = 'https://hyveup.de') =>
  new Request('https://example.supabase.co/functions/v1/report-notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) },
    body: '{}',
  });

describe('report-notify function', () => {
  it('mails each new report to the owner', async () => {
    const { deps, mails, released, limits } = setup([report(), report({ id: 'b', target_type: 'organizer', target_id: 'o1', target_name: 'Club N!', reason: 'offensive' })]);
    const response = await handle(post(), deps);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', sent: 2, failed: 0 });
    expect(limits).toEqual([BATCH]);
    expect(released).toEqual([]);
    expect(mails.map((m) => m.subject)).toEqual([
      '[hyve up] Neue Meldung: Event „The Party“ (Betrug oder Spam)',
      '[hyve up] Neue Meldung: Veranstalter „Club N!“ (Beleidigend, hasserfüllt oder anstößig)',
    ]);
    expect(mails[0].to).toEqual(['owner@example.com']);
    expect(mails[0].replyTo).toBe('ben@example.com');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('https://hyveup.de');
  });

  it('works from the native apps (no Origin) and sends nothing when nothing is new', async () => {
    const { deps, mails } = setup([]);
    const response = await handle(post(null), deps);
    expect(await response.json()).toEqual({ status: 'ok', sent: 0, failed: 0 });
    expect(mails).toEqual([]);
  });

  it('gives back the reports whose e-mail failed', async () => {
    const { deps, mails, released } = setup([report(), report({ id: 'b', target_name: 'Kaputt' })], { failFor: ['Kaputt'] });
    const response = await handle(post(), deps);
    expect(await response.json()).toEqual({ status: 'ok', sent: 1, failed: 1 });
    expect(mails).toHaveLength(1);
    expect(released).toEqual([['b']]);
  });

  it('refuses other websites, other methods and a broken database', async () => {
    expect((await handle(post('https://evil.example'), setup().deps)).status).toBe(403);
    expect((await handle(new Request('https://x/', { method: 'GET' }), setup().deps)).status).toBe(405);
    const preflight = await handle(new Request('https://x/', { method: 'OPTIONS', headers: { Origin: 'https://hyveup.de' } }), setup().deps);
    expect(preflight.status).toBe(204);
    expect((await handle(post(), setup([], { claimFails: true }).deps)).status).toBe(500);
    const { deps, mails } = setup();
    expect((await handle(post(), { ...deps, to: [] })).status).toBe(500);
    expect(mails).toEqual([]);
  });

  it('uses the same reason labels as the "Melden" sheet', () => {
    expect(REASON_LABELS).toEqual(Object.fromEntries(reportReasons.map((r) => [r.id, r.label])));
  });
});

describe('report e-mail', () => {
  const deps = { to: ['owner@example.com'], appUrl: 'https://hyveup.de', dashboardUrl: 'https://supabase.com/dashboard/project/abc/editor' };

  it('has the facts, links and escapes what people typed', () => {
    const mail = reportMail(report(), deps);
    expect(mail.text).toContain('Details: Ticketlink führt auf <eine> fremde Seite.');
    expect(mail.text).toContain('Gemeldet von: Ben Kraus <ben@example.com>');
    expect(mail.text).toContain('Gemeldet am: 26.10.2026, 02:30 Uhr');
    expect(mail.text).toContain('Ansehen: https://hyveup.de/event/860684ef-8681-b3b8-9e0f-07721fee2eab');
    expect(mail.html).toContain('&lt;eine&gt;');
    expect(mail.html).not.toContain('<eine>');
    expect(mail.html).toContain('href="https://supabase.com/dashboard/project/abc/editor"');
    expect(mail.html).toContain('mailto:ben%40example.com?subject=');
  });

  it('links organizers without an organizer page id too', () => {
    const mail = reportMail(report({ target_type: 'organizer', target_id: 'user:abc', target_name: 'Lea Huber' }), deps);
    expect(mail.text).toContain('Ansehen: https://hyveup.de/organizer/user%3Aabc');
    expect(mail.subject).toContain('Veranstalter „Lea Huber“');
  });

  it('works when the reporter deleted their account', () => {
    const mail = reportMail(report({ reporter_email: null, reporter_name: null, details: null }), deps);
    expect(mail.text).toContain('Gemeldet von: Konto inzwischen gelöscht');
    expect(mail.text).toContain('Details: (keine)');
    expect(mail.text).not.toContain('Vorlage:');
    expect(mail.replyTo).toBeUndefined();
  });

  it('offers German answer templates (receipt, removed, kept)', () => {
    const templates = answerTemplates(report());
    expect(templates.map((t) => t.label)).toEqual(['Eingang bestätigen', 'Entfernt', 'Nicht entfernt']);
    expect(templates[0].body).toMatch(/^Hallo Ben,/);
    expect(templates[0].body).toContain('das Event „The Party“');
    expect(templates[0].subject).toBe('Deine Meldung bei hyve up: The Party');
    expect(answerTemplates(report({ reporter_name: null }))[0].body).toMatch(/^Hallo,/);
  });
});
