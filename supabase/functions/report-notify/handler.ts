// The report-notify Edge Function's logic, free of Deno and network code so Jest can test it
// (__tests__/report-notify-function.test.ts). index.ts wires it to Supabase and the e-mail sender.
//
// The app POSTs here (with the signed-in person's JWT) right after "Melden". The function sends the
// owner one e-mail per report that nobody was told about yet, whoever calls it, so calling it twice
// or with a stranger's token sends nothing new. Reports whose e-mail fails are given back to the
// database and go out with the next call.

export type Mail = { to: string[]; subject: string; html: string; text: string; replyTo?: string };

export type PendingReport = {
  id: string;
  target_type: 'event' | 'organizer';
  target_id: string;
  target_name: string;
  reason: string;
  details: string | null;
  reporter_name: string | null;
  reporter_email: string | null;
  created_at: string;
};

export type Deps = {
  /** claim_report_notifications(): marks up to `limit` new reports as mailed and returns them. */
  claim: (limit: number) => Promise<PendingReport[]>;
  /** release_report_notifications(): gives back reports whose e-mail could not be sent. */
  release: (ids: string[]) => Promise<void>;
  sendMail: (mail: Mail) => Promise<void>;
  /** Who gets the e-mails (the owner). */
  to: string[];
  /** Where the app lives, without a trailing slash, e.g. https://hyveup.de */
  appUrl: string;
  /** Link to the reports table in the Supabase dashboard. */
  dashboardUrl: string;
  isAllowedOrigin: (origin: string) => boolean;
  log?: (message: string, error?: unknown) => void;
};

/** Same labels as the "Melden" sheet (src/lib/reports.ts; a unit test keeps them equal). */
export const REASON_LABELS: Record<string, string> = {
  misleading: 'Falsche oder irreführende Angaben',
  scam: 'Betrug oder Spam',
  offensive: 'Beleidigend, hasserfüllt oder anstößig',
  illegal: 'Rechtswidrig oder gefährlich',
  minors: 'Jugendschutz (z. B. Alkohol für Minderjährige)',
  other: 'Etwas anderes',
};

/** At most this many e-mails per call; the rest go out with the next report. */
export const BATCH = 10;

/** Origins of the app: the domain, the Vercel addresses (production and previews) and local tests. */
export function defaultAllowedOrigin(origin: string): boolean {
  return (
    /^https:\/\/(www\.)?hyveup\.de$/.test(origin) ||
    /^https:\/\/hyve-up(-[a-z0-9-]+)?\.vercel\.app$/.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  );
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

function json(status: number, body: Record<string, unknown>, origin: string | null, deps: Deps): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin, deps), 'Content-Type': 'application/json' } });
}

export async function handle(request: Request, deps: Deps): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin, deps) });
  if (request.method !== 'POST') return json(405, { status: 'error' }, origin, deps);
  // Native apps send no Origin; browsers on other sites are refused.
  if (origin && !deps.isAllowedOrigin(origin)) return json(403, { status: 'error' }, origin, deps);
  if (deps.to.length === 0) {
    deps.log?.('report-notify: no recipient configured');
    return json(500, { status: 'error' }, origin, deps);
  }

  let reports: PendingReport[];
  try {
    reports = await deps.claim(BATCH);
  } catch (error) {
    deps.log?.('report-notify: claim failed', error);
    return json(500, { status: 'error' }, origin, deps);
  }

  const failed: string[] = [];
  for (const report of reports) {
    try {
      await deps.sendMail(reportMail(report, deps));
    } catch (error) {
      deps.log?.(`report-notify: e-mail for report ${report.id} failed`, error);
      failed.push(report.id);
    }
  }
  if (failed.length > 0) {
    try {
      await deps.release(failed);
    } catch (error) {
      deps.log?.('report-notify: release failed', error);
    }
  }
  return json(200, { status: 'ok', sent: reports.length - failed.length, failed: failed.length }, origin, deps);
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function berlinTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function mailto(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Answer templates for the reporter ("du"; Art. 16 DSA: confirm receipt, then tell the decision). */
export function answerTemplates(report: PendingReport): { label: string; subject: string; body: string }[] {
  const hello = report.reporter_name ? `Hallo ${report.reporter_name.split(' ')[0]},` : 'Hallo,';
  const what = report.target_type === 'event' ? `das Event „${report.target_name}“` : `„${report.target_name}“`;
  const subject = `Deine Meldung bei hyve up: ${report.target_name}`;
  const bye = '\n\nViele Grüße\ndein hyve up Team';
  return [
    {
      label: 'Eingang bestätigen',
      subject,
      body: `${hello}\n\ndanke für deine Meldung zu ${what}. Wir haben sie erhalten und prüfen sie so schnell wie möglich, meist innerhalb von 24 Stunden. Sobald wir entschieden haben, schreiben wir dir.${bye}`,
    },
    {
      label: 'Entfernt',
      subject,
      body: `${hello}\n\nwir haben deine Meldung zu ${what} geprüft und den Inhalt entfernt, weil er gegen unsere Nutzungsbedingungen verstößt. Danke, dass du hilfst, hyve up sicher zu halten.${bye}`,
    },
    {
      label: 'Nicht entfernt',
      subject,
      body: `${hello}\n\nwir haben deine Meldung zu ${what} sorgfältig geprüft. Wir konnten keinen Verstoß gegen unsere Nutzungsbedingungen oder geltendes Recht feststellen, deshalb bleibt der Inhalt online. Wenn du weitere Hinweise hast, antworte einfach auf diese E-Mail.${bye}`,
    },
  ];
}

export function reportMail(report: PendingReport, deps: Pick<Deps, 'to' | 'appUrl' | 'dashboardUrl'>): Mail {
  const kind = report.target_type === 'event' ? 'Event' : 'Veranstalter';
  const reason = REASON_LABELS[report.reason] ?? report.reason;
  const link = `${deps.appUrl}/${report.target_type === 'event' ? 'event' : 'organizer'}/${encodeURIComponent(report.target_id)}`;
  const reporter = report.reporter_email
    ? `${report.reporter_name ?? 'Ohne Namen'} <${report.reporter_email}>`
    : 'Konto inzwischen gelöscht';
  const when = berlinTime(report.created_at);
  const subject = `[hyve up] Neue Meldung: ${kind} „${report.target_name}“ (${reason})`;
  const templates = report.reporter_email ? answerTemplates(report) : [];

  const rows: [string, string][] = [
    [kind, report.target_name],
    ['Grund', reason],
    ['Details', report.details ?? '(keine)'],
    ['Gemeldet von', reporter],
    ['Gemeldet am', `${when} Uhr`],
    ['Meldungs-ID', report.id],
  ];

  const text = [
    `Neue Meldung in hyve up. Bitte innerhalb von 24 Stunden prüfen.`,
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    `Ansehen: ${link}`,
    `Alle Meldungen: ${deps.dashboardUrl}`,
    '',
    'So geht es weiter:',
    '1. Inhalt ansehen und entscheiden (Nutzungsbedingungen Abschnitt 7).',
    '2. Der meldenden Person antworten (Vorlagen unten oder Antworten auf diese E-Mail).',
    '3. Im Supabase-Dashboard "status" auf resolved oder rejected setzen.',
    ...templates.flatMap((t) => ['', `--- Vorlage: ${t.label} ---`, `Betreff: ${t.subject}`, t.body]),
  ].join('\n');

  const button = (href: string, label: string, primary = false) =>
    `<a href="${escapeHtml(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:700;${
      primary ? 'background:#620CF6;color:#fff' : 'background:#F1EBFE;color:#620CF6'
    }">${escapeHtml(label)}</a>`;

  const html = `<!doctype html>
<html lang="de"><body style="margin:0;padding:24px;background:#f5f5f7;font-family:Rubik,Helvetica,Arial,sans-serif;color:#1d1d1f">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:28px">
<p style="margin:0 0 4px;font-size:13px;color:#620CF6;font-weight:700">NEUE MELDUNG · ${escapeHtml(kind.toUpperCase())}</p>
<h1 style="margin:0 0 8px;font-size:22px">${escapeHtml(report.target_name)}</h1>
<p style="margin:0 0 20px;color:#6e6e73">Bitte innerhalb von 24 Stunden prüfen.</p>
<table style="width:100%;border-collapse:collapse;margin:0 0 20px;font-size:15px">
${rows
  .map(
    ([k, v]) =>
      `<tr><td style="padding:6px 12px 6px 0;color:#6e6e73;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
  )
  .join('\n')}
</table>
<p style="margin:0 0 20px">${button(link, `${kind} ansehen`, true)}${button(deps.dashboardUrl, 'Alle Meldungen im Dashboard')}</p>
${
  templates.length
    ? `<p style="margin:0 0 8px;font-weight:700">Antwort an die meldende Person</p>
<p style="margin:0 0 20px">${templates.map((t) => button(mailto(report.reporter_email!, t.subject, t.body), t.label)).join('')}</p>`
    : ''
}
<p style="margin:0;font-size:13px;color:#6e6e73">Danach im Supabase-Dashboard bei dieser Meldung „status“ auf <b>resolved</b> (entfernt) oder <b>rejected</b> (bleibt) setzen. Regeln: Nutzungsbedingungen Abschnitt 7.</p>
</div></body></html>`;

  return { to: deps.to, subject, html, text, replyTo: report.reporter_email ?? undefined };
}
