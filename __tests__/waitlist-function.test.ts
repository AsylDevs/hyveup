import { describe, expect, it } from '@jest/globals';

import { confirmationMail, defaultAllowedOrigin, handle, type Deps, type Mail } from '../supabase/functions/waitlist/handler';

const TOKEN = '3f2b8c1e-5d4a-4e6f-9a0b-1c2d3e4f5a6b';
const PAGE = 'https://hyveup.de/willkommen';

function setup(answers: Record<string, unknown> = {}) {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const mails: Mail[] = [];
  const deps: Deps = {
    rpc: async (fn, args) => {
      calls.push({ fn, args });
      const answer = answers[fn];
      if (answer instanceof Error) throw answer;
      return answer;
    },
    sendMail: async (mail) => {
      if (answers.sendMail instanceof Error) throw answers.sendMail;
      mails.push(mail);
    },
    pageUrl: PAGE,
    isAllowedOrigin: defaultAllowedOrigin,
  };
  return { calls, mails, deps };
}

const post = (body: unknown, origin = 'https://hyveup.de') =>
  new Request('https://example.supabase.co/functions/v1/waitlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const join = (overrides: Record<string, unknown> = {}) => ({
  action: 'join',
  email: ' Lena@Example.com ',
  role: 'gast',
  consent: true,
  consentVersion: '2026-10',
  ...overrides,
});

describe('waitlist function', () => {
  it('adds the address and sends the confirmation e-mail', async () => {
    const { calls, mails, deps } = setup({ waitlist_request: { action: 'send', token: TOKEN } });
    const response = await handle(post(join({ organization: 'Sollte weg' })), deps);
    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('https://hyveup.de');
    expect(await response.json()).toMatchObject({ status: 'pending' });
    expect(calls).toEqual([
      {
        fn: 'waitlist_request',
        args: { p_email: 'lena@example.com', p_role: 'gast', p_organization: null, p_consent_version: '2026-10' },
      },
    ]);
    expect(mails).toHaveLength(1);
    expect(mails[0].to).toBe('lena@example.com');
    expect(mails[0].subject).toBe('Bitte bestätige deine Anmeldung bei hyve up');
    expect(mails[0].text).toContain(`${PAGE}?bestaetigen=${TOKEN}`);
    expect(mails[0].html).toContain(`${PAGE}?abmelden=${TOKEN}`);
    expect(mails[0].unsubscribeUrl).toBe(`${PAGE}?abmelden=${TOKEN}`);
  });

  it('keeps the organization for organizers and writes to them with "Sie"', async () => {
    const { calls, mails, deps } = setup({ waitlist_request: { action: 'send', token: TOKEN } });
    await handle(post(join({ role: 'veranstalter', organization: '  Club Test  ' })), deps);
    expect(calls[0].args.p_organization).toBe('Club Test');
    expect(mails[0].subject).toBe('Bitte bestätigen Sie Ihre Anmeldung bei hyve up');
  });

  it('gives the same answer for waiting and confirmed addresses, without an e-mail', async () => {
    for (const action of ['wait', 'confirmed']) {
      const { mails, deps } = setup({ waitlist_request: { action } });
      const response = await handle(post(join()), deps);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ status: 'pending' });
      expect(mails).toHaveLength(0);
    }
  });

  it('checks the input before touching the database', async () => {
    const cases: [Record<string, unknown>, number, RegExp][] = [
      [{ email: 'kein-at' }, 400, /gültige E-Mail/],
      [{ consent: false }, 400, /schreiben dürfen/],
      [{ role: 'admin' }, 400, /unvollständig/],
      [{ consentVersion: '' }, 400, /unvollständig/],
    ];
    for (const [overrides, status, message] of cases) {
      const { calls, deps } = setup();
      const response = await handle(post(join(overrides)), deps);
      expect(response.status).toBe(status);
      expect((await response.json()).message).toMatch(message);
      expect(calls).toHaveLength(0);
    }
    const { deps } = setup();
    expect((await handle(post('{kaputt'), deps)).status).toBe(400);
    expect((await handle(post({ action: 'drop' }), deps)).status).toBe(400);
  });

  it('pretends to accept bots that fill in the hidden field', async () => {
    const { calls, mails, deps } = setup();
    const response = await handle(post(join({ website: 'http://spam.example' })), deps);
    expect(response.status).toBe(200);
    expect(calls).toHaveLength(0);
    expect(mails).toHaveLength(0);
  });

  it('reports the daily limit, mail failures and database errors in German', async () => {
    let { deps } = setup({ waitlist_request: { action: 'limit' } });
    let response = await handle(post(join()), deps);
    expect(response.status).toBe(429);
    expect((await response.json()).message).toMatch(/morgen/);

    ({ deps } = setup({ waitlist_request: { action: 'send', token: TOKEN }, sendMail: new Error('smtp down') }));
    response = await handle(post(join()), deps);
    expect(response.status).toBe(502);
    expect((await response.json()).message).toMatch(/ein paar Minuten/);

    ({ deps } = setup({ waitlist_request: new Error('db down') }));
    response = await handle(post(join()), deps);
    expect(response.status).toBe(500);
    expect((await response.json()).message).toMatch(/schiefgelaufen/);
  });

  it('confirms with a token', async () => {
    let { calls, deps } = setup({ waitlist_confirm: 'confirmed' });
    let response = await handle(post({ action: 'confirm', token: TOKEN.toUpperCase() }), deps);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: 'confirmed', message: expect.stringMatching(/auf der Warteliste/) });
    expect(calls).toEqual([{ fn: 'waitlist_confirm', args: { p_token: TOKEN } }]);

    ({ deps } = setup({ waitlist_confirm: 'already' }));
    expect(await (await handle(post({ action: 'confirm', token: TOKEN }), deps)).json()).toMatchObject({ status: 'confirmed' });

    ({ deps } = setup({ waitlist_confirm: 'unknown' }));
    expect((await handle(post({ action: 'confirm', token: TOKEN }), deps)).status).toBe(404);

    ({ calls, deps } = setup());
    response = await handle(post({ action: 'confirm', token: 'nicht-gueltig' }), deps);
    expect(response.status).toBe(404);
    expect(calls).toHaveLength(0);
  });

  it('unsubscribes with a token and answers the same for unknown links', async () => {
    let { calls, deps } = setup({ waitlist_unsubscribe: true });
    let response = await handle(post({ action: 'unsubscribe', token: TOKEN }), deps);
    expect(await response.json()).toMatchObject({ status: 'unsubscribed' });
    expect(calls).toEqual([{ fn: 'waitlist_unsubscribe', args: { p_token: TOKEN } }]);

    ({ calls, deps } = setup());
    response = await handle(post({ action: 'unsubscribe', token: 'x' }), deps);
    expect(response.status).toBe(200);
    expect(calls).toHaveLength(0);
  });

  it('only talks to its own pages from the browser', async () => {
    const { deps } = setup();
    const preflight = await handle(
      new Request('https://example.supabase.co/functions/v1/waitlist', {
        method: 'OPTIONS',
        headers: { Origin: 'https://hyve-up-git-nightly-asylbekbug-gmailcoms-projects.vercel.app' },
      }),
      deps,
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('Access-Control-Allow-Methods')).toContain('POST');

    const foreign = await handle(post(join(), 'https://evil.example'), deps);
    expect(foreign.status).toBe(403);
    expect(foreign.headers.get('Access-Control-Allow-Origin')).toBeNull();

    expect((await handle(new Request('https://example.supabase.co/functions/v1/waitlist'), deps)).status).toBe(405);
    for (const origin of ['https://hyveup.de', 'https://www.hyveup.de', 'https://hyve-up.vercel.app', 'http://localhost:8081']) {
      expect(defaultAllowedOrigin(origin)).toBe(true);
    }
    for (const origin of ['https://hyveup.de.evil.example', 'http://hyveup.de', 'https://other.vercel.app']) {
      expect(defaultAllowedOrigin(origin)).toBe(false);
    }
  });

  it('keeps the links intact in the e-mail', () => {
    const mail = confirmationMail('a@b.de', 'gast', TOKEN, PAGE);
    expect(mail.html).toContain(`href="${PAGE}?bestaetigen=${TOKEN}"`);
    expect(mail.html).toContain('Impressum');
    expect(mail.text).toContain('30 Tagen');
  });
});
