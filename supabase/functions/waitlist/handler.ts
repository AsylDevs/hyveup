// The waitlist Edge Function's logic, free of Deno and network code so Jest can test it
// (__tests__/waitlist-function.test.ts). index.ts wires it to Supabase and the e-mail sender.
//
// POST JSON, from the landing page (hyveup.de/willkommen):
//   { action: 'join', email, role: 'gast' | 'veranstalter', organization?, consent: true, consentVersion, website? }
//   { action: 'confirm', token }      from the link in the confirmation e-mail
//   { action: 'unsubscribe', token }  from the link in every e-mail
// Answers JSON { status, message } with a German message the page shows as is.
// The links in the e-mails open the landing page, which posts the token here. They don't call this
// function directly, so mail scanners that open links can't confirm or unsubscribe anybody.

export type Role = 'gast' | 'veranstalter';

export type Mail = { to: string; subject: string; html: string; text: string; unsubscribeUrl: string };

export type Deps = {
  /** Calls a database function with the service-role key. */
  rpc: (fn: string, args: Record<string, unknown>) => Promise<unknown>;
  sendMail: (mail: Mail) => Promise<void>;
  /** Where the landing page lives, without a trailing slash, e.g. https://hyveup.de/willkommen */
  pageUrl: string;
  /** Origins allowed to call the function from a browser. */
  isAllowedOrigin: (origin: string) => boolean;
  log?: (message: string, error?: unknown) => void;
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Origins of the hosted page: the domain, the Vercel addresses (production and previews) and local tests. */
export function defaultAllowedOrigin(origin: string): boolean {
  return (
    /^https:\/\/(www\.)?hyveup\.de$/.test(origin) ||
    /^https:\/\/hyve-up(-[a-z0-9-]+)?\.vercel\.app$/.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  );
}

const MESSAGES = {
  joined:
    'Fast geschafft! Wir haben dir eine E-Mail geschickt. Bitte klicke auf den Link darin, dann bist du auf der Warteliste.',
  confirmed: 'Danke, du bist auf der Warteliste! Wir melden uns, sobald hyve up in München startet.',
  alreadyConfirmed: 'Du bist schon auf der Warteliste. Wir melden uns zum Start.',
  unknownToken: 'Dieser Link ist abgelaufen oder ungültig. Trag dich einfach noch einmal ein.',
  unsubscribed: 'Du bist abgemeldet. Wir haben deine E-Mail-Adresse gelöscht.',
  limit: 'Gerade melden sich sehr viele an. Bitte versuch es morgen noch einmal.',
  invalidEmail: 'Bitte gib eine gültige E-Mail-Adresse ein.',
  consent: 'Bitte bestätige, dass wir dir schreiben dürfen.',
  invalid: 'Die Anfrage war unvollständig. Bitte lade die Seite neu und versuch es noch einmal.',
  mailFailed: 'Die E-Mail konnte gerade nicht verschickt werden. Bitte versuch es in ein paar Minuten noch einmal.',
  server: 'Da ist etwas schiefgelaufen. Bitte versuch es später noch einmal.',
} as const;

type Body = Record<string, unknown>;

function json(status: number, body: Body, origin: string | null, deps: Deps): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin, deps), 'Content-Type': 'application/json' } });
}

function cors(origin: string | null, deps: Deps): Record<string, string> {
  const headers: Record<string, string> = { Vary: 'Origin' };
  if (origin && deps.isAllowedOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, apikey, x-client-info';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

export async function handle(request: Request, deps: Deps): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors(origin, deps) });
  }
  if (request.method !== 'POST') {
    return json(405, { status: 'error', message: MESSAGES.invalid }, origin, deps);
  }
  if (origin && !deps.isAllowedOrigin(origin)) {
    return json(403, { status: 'error', message: MESSAGES.invalid }, origin, deps);
  }

  let body: Body;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    body = parsed as Body;
  } catch {
    return json(400, { status: 'error', message: MESSAGES.invalid }, origin, deps);
  }

  try {
    switch (body.action) {
      case 'join':
        return await join(body, origin, deps);
      case 'confirm':
        return await confirm(body, origin, deps);
      case 'unsubscribe':
        return await unsubscribe(body, origin, deps);
      default:
        return json(400, { status: 'error', message: MESSAGES.invalid }, origin, deps);
    }
  } catch (error) {
    deps.log?.('waitlist failed', error);
    return json(500, { status: 'error', message: MESSAGES.server }, origin, deps);
  }
}

async function join(body: Body, origin: string | null, deps: Deps): Promise<Response> {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const role: Role | null = body.role === 'gast' || body.role === 'veranstalter' ? body.role : null;
  const organization =
    role === 'veranstalter' && typeof body.organization === 'string' ? body.organization.trim().slice(0, 120) : '';
  const consentVersion = typeof body.consentVersion === 'string' ? body.consentVersion.trim() : '';

  if (!role || !consentVersion || consentVersion.length > 20) {
    return json(400, { status: 'error', message: MESSAGES.invalid }, origin, deps);
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return json(400, { status: 'error', message: MESSAGES.invalidEmail }, origin, deps);
  }
  if (body.consent !== true) {
    return json(400, { status: 'error', message: MESSAGES.consent }, origin, deps);
  }
  // Honeypot: a hidden field people never fill in. Bots get the normal answer and nothing happens.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return json(200, { status: 'pending', message: MESSAGES.joined }, origin, deps);
  }

  const result = (await deps.rpc('waitlist_request', {
    p_email: email,
    p_role: role,
    p_organization: organization || null,
    p_consent_version: consentVersion,
  })) as { action?: string; token?: string } | null;

  if (result?.action === 'limit') {
    return json(429, { status: 'error', message: MESSAGES.limit }, origin, deps);
  }
  if (result?.action === 'send' && result.token) {
    try {
      await deps.sendMail(confirmationMail(email, role, result.token, deps.pageUrl));
    } catch (error) {
      deps.log?.('sending the confirmation e-mail failed', error);
      return json(502, { status: 'error', message: MESSAGES.mailFailed }, origin, deps);
    }
  } else if (result?.action !== 'wait' && result?.action !== 'confirmed') {
    throw new Error(`unexpected answer from waitlist_request: ${JSON.stringify(result)}`);
  }
  // Same answer whether the address was new, waiting or already confirmed, so the form doesn't
  // tell strangers who is on the list.
  return json(200, { status: 'pending', message: MESSAGES.joined }, origin, deps);
}

function tokenOf(body: Body): string | null {
  return typeof body.token === 'string' && UUID_PATTERN.test(body.token) ? body.token.toLowerCase() : null;
}

async function confirm(body: Body, origin: string | null, deps: Deps): Promise<Response> {
  const token = tokenOf(body);
  const result = token ? await deps.rpc('waitlist_confirm', { p_token: token }) : 'unknown';
  if (result === 'confirmed') return json(200, { status: 'confirmed', message: MESSAGES.confirmed }, origin, deps);
  if (result === 'already') return json(200, { status: 'confirmed', message: MESSAGES.alreadyConfirmed }, origin, deps);
  return json(404, { status: 'unknown', message: MESSAGES.unknownToken }, origin, deps);
}

async function unsubscribe(body: Body, origin: string | null, deps: Deps): Promise<Response> {
  const token = tokenOf(body);
  if (token) await deps.rpc('waitlist_unsubscribe', { p_token: token });
  // Unknown links get the same answer: either way the address is not on the list.
  return json(200, { status: 'unsubscribed', message: MESSAGES.unsubscribed }, origin, deps);
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The double opt-in e-mail: "du" for guests, "Sie" for organizers, like the landing page. */
export function confirmationMail(to: string, role: Role, token: string, pageUrl: string): Mail {
  const confirmUrl = `${pageUrl}?bestaetigen=${token}`;
  const unsubscribeUrl = `${pageUrl}?abmelden=${token}`;
  const sie = role === 'veranstalter';
  const subject = sie ? 'Bitte bestätigen Sie Ihre Anmeldung bei hyve up' : 'Bitte bestätige deine Anmeldung bei hyve up';
  const lines = sie
    ? {
        hello: 'Hallo,',
        intro:
          'vielen Dank für Ihr Interesse an hyve up. Bitte bestätigen Sie mit einem Klick, dass wir Ihnen zum Start in München schreiben dürfen:',
        button: 'Anmeldung bestätigen',
        ignore:
          'Sie haben sich nicht angemeldet? Dann ignorieren Sie diese E-Mail einfach. Ohne Bestätigung löschen wir die Adresse nach 30 Tagen.',
        unsubscribe: 'Abmelden',
      }
    : {
        hello: 'Hey,',
        intro:
          'schön, dass du dabei sein willst! Bitte bestätige mit einem Klick, dass wir dir zum Start von hyve up in München schreiben dürfen:',
        button: 'Ja, ich bin dabei',
        ignore:
          'Du hast dich nicht angemeldet? Dann ignorier diese E-Mail einfach. Ohne Bestätigung löschen wir die Adresse nach 30 Tagen.',
        unsubscribe: 'Abmelden',
      };
  const footer = 'hyve up · München · Impressum: https://hyveup.de/info/impressum';

  const text = [
    lines.hello,
    '',
    lines.intro,
    confirmUrl,
    '',
    lines.ignore,
    '',
    `${lines.unsubscribe}: ${unsubscribeUrl}`,
    footer,
  ].join('\n');

  const html = `<!doctype html><html lang="de"><body style="margin:0;background:#f5f3fb">
<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:16px;line-height:1.5;color:#1d1d1f;max-width:520px;margin:0 auto;padding:32px 24px">
<p style="font-size:22px;font-weight:800;color:#620CF6;margin:0 0 24px">hyve up</p>
<p style="margin:0 0 12px">${escapeHtml(lines.hello)}</p>
<p style="margin:0 0 24px">${escapeHtml(lines.intro)}</p>
<p style="margin:0 0 28px"><a href="${escapeHtml(confirmUrl)}" style="display:inline-block;background:#620CF6;color:#fff;text-decoration:none;font-weight:700;padding:14px 24px;border-radius:999px">${escapeHtml(lines.button)}</a></p>
<p style="margin:0 0 24px;font-size:14px;color:#6e6e73">${escapeHtml(lines.ignore)}</p>
<p style="margin:0;font-size:12px;color:#6e6e73"><a href="${escapeHtml(unsubscribeUrl)}" style="color:#6e6e73">${escapeHtml(lines.unsubscribe)}</a> · hyve up · München · <a href="https://hyveup.de/info/impressum" style="color:#6e6e73">Impressum</a></p>
</div></body></html>`;

  return { to, subject, html, text, unsubscribeUrl };
}
