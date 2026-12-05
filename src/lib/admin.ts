import type { AdminBetaWeek, AdminNumbers, AdminReport, NewTeamOrganizer, ReportStatus, VerificationStatus } from '@/api/types';
import { reportReasons } from '@/lib/reports';

/** "Verwaltung" (Profil, only for the hyve up team): texts and small helpers. */

export const ADMIN_ONLY = 'Das ist nur für das hyve up Team.';
/** "Konto löschen" for the last team member while the team still has events for organizers. */
export const LAST_TEAM_MEMBER =
  'Du bist das einzige Teammitglied. Deine Events für Veranstalter ohne Konto würden sonst mitgelöscht. Lösche sie zuerst in der Verwaltung oder nimm vorher ein weiteres Teammitglied auf.';
export const REOPEN_TAKEN =
  'Diese Person hat dasselbe inzwischen noch einmal gemeldet. Die neuere Meldung ist offen.';

export const verificationLabels: Record<VerificationStatus, string> = {
  pending: 'Wartet',
  verified: 'Verifiziert',
  rejected: 'Abgelehnt',
};

export const reportStatusLabels: Record<ReportStatus, string> = {
  open: 'Offen',
  resolved: 'Entfernt',
  rejected: 'Bleibt online',
};

export function reasonLabel(reason: string) {
  return reportReasons.find((r) => r.id === reason)?.label ?? reason;
}

/** The "Zahlen" box: label and value, in this order. */
export function numberRows(n: AdminNumbers): { label: string; value: string }[] {
  const fmt = (value: number) => value.toLocaleString('de-DE');
  const plus = (week: number) => (week ? ` (+${fmt(week)})` : '');
  return [
    { label: 'Personen', value: `${fmt(n.people)}${plus(n.peopleWeek)}` },
    { label: 'Unternehmen', value: n.companiesPending ? `${fmt(n.companies)} (${fmt(n.companiesPending)} warten)` : fmt(n.companies) },
    { label: 'Echte kommende Events', value: fmt(n.eventsUpcoming) },
    { label: 'Aufrufe (7 Tage)', value: fmt(n.viewsWeek) },
    { label: 'Gemerkt (7 Tage)', value: fmt(n.savesWeek) },
    { label: 'Voucher (7 Tage)', value: fmt(n.vouchersWeek) },
    { label: 'Warteliste', value: fmt(n.waitlist) },
    { label: 'Offene Meldungen', value: fmt(n.reportsOpen) },
    { label: 'App-Fehler (24 Std.)', value: fmt(n.errorsDay) },
  ];
}

/** One week of the beta scorecard: label and value, in this order. */
export function betaWeekRows(w: AdminBetaWeek): { label: string; value: string }[] {
  const fmt = (value: number) => value.toLocaleString('de-DE');
  return [
    { label: 'Neue Personen', value: `${fmt(w.peopleNew)} (gesamt ${fmt(w.peopleTotal)})` },
    { label: 'Aktiv', value: w.returning ? `${fmt(w.active)} (${fmt(w.returning)} wiederkehrend)` : fmt(w.active) },
    { label: 'Gemerkt', value: fmt(w.saves) },
    { label: 'Voucher', value: fmt(w.vouchers) },
    { label: 'Aufrufe', value: fmt(w.views) },
    { label: 'Echte Events', value: w.events ? `${fmt(w.events)} von ${fmt(w.organizersActive)} ${w.organizersActive === 1 ? 'Veranstalter' : 'Veranstaltern'}` : '0' },
    { label: 'Verifizierte Unternehmen', value: fmt(w.companiesVerified) },
    { label: 'Warteliste', value: fmt(w.waitlist) },
  ];
}

/** "28.11.2026, 14:05" in München time. */
export function berlinDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}.${get('month')}.${get('year')}, ${get('hour')}:${get('minute')}`;
}

/** True when a report has been open for more than 24 hours (the stores expect a reaction by then). */
export function overdue(report: Pick<AdminReport, 'status' | 'createdAt'>, now = Date.now()) {
  return report.status === 'open' && now - Date.parse(report.createdAt) > 24 * 3600 * 1000;
}

export type AnswerKind = 'received' | 'resolved' | 'rejected';

/**
 * The answer to the reporter ("du"; Art. 16 DSA: confirm receipt, then tell the decision). The same
 * texts as the buttons in the report e-mail (`supabase/functions/report-notify/handler.ts`, a unit
 * test keeps them equal).
 */
export function reportAnswer(
  report: Pick<AdminReport, 'target' | 'targetName' | 'reporterName'>,
  kind: AnswerKind,
): { subject: string; body: string } {
  const hello = report.reporterName ? `Hallo ${report.reporterName.split(' ')[0]},` : 'Hallo,';
  const what = report.target === 'event' ? `das Event „${report.targetName}“` : `„${report.targetName}“`;
  const subject = `Deine Meldung bei hyve up: ${report.targetName}`;
  const bye = '\n\nViele Grüße\ndein hyve up Team';
  const text: Record<AnswerKind, string> = {
    received: `danke für deine Meldung zu ${what}. Wir haben sie erhalten und prüfen sie so schnell wie möglich, meist innerhalb von 24 Stunden. Sobald wir entschieden haben, schreiben wir dir.`,
    resolved: `wir haben deine Meldung zu ${what} geprüft und den Inhalt entfernt, weil er gegen unsere Nutzungsbedingungen verstößt. Danke, dass du hilfst, hyve up sicher zu halten.`,
    rejected: `wir haben deine Meldung zu ${what} sorgfältig geprüft. Wir konnten keinen Verstoß gegen unsere Nutzungsbedingungen oder geltendes Recht feststellen, deshalb bleibt der Inhalt online. Wenn du weitere Hinweise hast, antworte einfach auf diese E-Mail.`,
  };
  return { subject, body: `${hello}\n\n${text[kind]}${bye}` };
}

export function mailto(to: string, subject: string, body: string) {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const ORGANIZER_EXISTS = 'Diesen Veranstalter gibt es schon. Trag das Event unter dem bestehenden ein.';
export const ORGANIZER_NAME_TAKEN = 'Einen Veranstalter mit diesem Namen gibt es schon.';
export const NO_COMPANY_ACCOUNT =
  'Mit dieser E-Mail-Adresse gibt es kein bestätigtes Unternehmenskonto. Der Veranstalter muss sich zuerst als Unternehmen registrieren.';

/**
 * "Veranstalter anlegen" (organizers without an account, whose events the team enters): the
 * cleaned input, or a German message for the first problem.
 */
export function teamOrganizerInput(raw: { name: string; email: string; address: string }): NewTeamOrganizer | { error: string } {
  const name = raw.name.trim().replace(/\s+/g, ' ');
  const email = raw.email.trim().toLowerCase();
  const address = raw.address.trim();
  if (!name) return { error: 'Bitte gib den Namen des Veranstalters ein.' };
  if (name.length > 120) return { error: 'Der Name darf höchstens 120 Zeichen haben.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Bitte prüf die E-Mail-Adresse.' };
  if (address.length > 200) return { error: 'Die Adresse darf höchstens 200 Zeichen haben.' };
  return { name, ...(email ? { email } : {}), ...(address ? { address } : {}) };
}

/**
 * The organizer a new event goes under: the one the team picked, else (for a copy of a team event)
 * the original's organizer, else the company's own organizer. `undefined` publishes under the
 * person's own name.
 */
export function eventOrganizerId(input: { organizerId?: string }, profileOrganizerId: string | undefined, source?: { organizer: { id: string } }) {
  if (input.organizerId) return input.organizerId;
  const copied = source?.organizer.id;
  if (copied && !copied.startsWith('user:') && copied !== profileOrganizerId) return copied;
  return profileOrganizerId;
}
