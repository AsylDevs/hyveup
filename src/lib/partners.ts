import type { AdminPartnerWeek, AdminWelcome, VerificationStatus } from '@/api/types';

/**
 * "Verwaltung" → "Partner": the Monday numbers mail per partner (outreach kit, `onboarding.md` §I),
 * filled from the partner's real numbers. Pure helpers, unit-tested.
 */

const DAY_MS = 24 * 3600 * 1000;

/** "YYYY-MM-DD" of a moment in German time. */
export function berlinDay(at: Date | string | number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(at));
}

const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Monday and Sunday ("YYYY-MM-DD") of the running week (0), last week (1), … in German time. */
export function berlinWeek(weeksBack: number, now: Date | number = Date.now()): { from: string; to: string } {
  const today = berlinDay(now);
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday 0 … Sunday 6
  const from = addDays(today, -weekday - 7 * weeksBack);
  return { from, to: addDays(from, 6) };
}

/** True when `iso` falls into the week (German days, both ends included). */
export function inWeek(iso: string | undefined, week: { from: string; to: string }) {
  if (!iso) return false;
  const day = iso.length === 10 ? iso : berlinDay(iso);
  return day >= week.from && day <= week.to;
}

/** "23.11.–29.11.2026" */
export function weekLabel(from: string, to: string) {
  const [fy, fm, fd] = from.split('-');
  const [ty, tm, td] = to.split('-');
  return `${fd}.${fm}.${fy === ty ? '' : fy}–${td}.${tm}.${ty}`;
}

/** No saves and no vouchers in this week and the one before: send a suggestion, not the zeros again. */
export function quietTwoWeeks(p: AdminPartnerWeek) {
  return p.savesWeek + p.vouchersWeek + p.savesPrevWeek + p.vouchersPrevWeek === 0;
}

/** Most vouchers first, then saves, views, then by name (like `partner-numbers.sql`). */
export function sortPartners(list: AdminPartnerWeek[]) {
  return [...list].sort(
    (a, b) =>
      b.vouchersWeek - a.vouchersWeek || b.savesWeek - a.savesWeek || b.viewsWeek - a.viewsWeek || a.name.localeCompare(b.name, 'de'),
  );
}

const fmt = (n: number) => n.toLocaleString('de-DE');
const firstName = (p: AdminPartnerWeek) => p.contactName?.trim().split(/\s+/)[0];

/** The lines of numbers, as in the mail and on the card. */
export function partnerLines(p: AdminPartnerWeek): string[] {
  return [
    `${fmt(p.eventsWeek)} ${p.eventsWeek === 1 ? 'Event' : 'Events'} auf der Karte`,
    `${fmt(p.viewsWeek)} ${p.viewsWeek === 1 ? 'Aufruf' : 'Aufrufe'} Ihrer Event-Seiten`,
    `${fmt(p.savesWeek)}× gemerkt (insgesamt ${fmt(p.savesTotal)})`,
    `${fmt(p.vouchersWeek)} Voucher gesichert (insgesamt ${fmt(p.vouchersTotal)})`,
  ];
}

/**
 * The e-mail ("Sie"). `running` is the week that isn't over yet. Real numbers only, never rounded;
 * after two quiet weeks a suggestion instead of the zeros. The team adds its own sentence in the
 * mail program before sending.
 */
export function partnerMail(p: AdminPartnerWeek, running = false): { subject: string; body: string } {
  const label = weekLabel(p.weekFrom, p.weekTo);
  const subject = `Ihre hyve-up-Woche ${label.replace(/\d{4}$/, '')}`;
  const name = firstName(p);
  const hello = name ? `Hallo ${name},` : `Hallo Team von ${p.name},`;
  const bye = '\n\nViele Grüße\nIhr hyve up Team';
  if (quietTwoWeeks(p)) {
    const text = p.eventsWeek
      ? 'Ihre Events waren in den letzten zwei Wochen auf der Karte, gemerkt oder Voucher gesichert hat sie aber noch niemand. Wir starten gerade, die Zahlen wachsen mit jedem Partner. Ein Vorschlag: ein helleres Titelfoto, ein Deal, der früher am Abend gilt, oder ein Event an einem anderen Abend. Sollen wir das zusammen anpassen? Ich ändere es gern für Sie.'
      : 'in den letzten zwei Wochen gab es bei hyve up keine Events von Ihnen, deshalb haben wir diesmal keine Zahlen für Sie. Haben Sie schon Termine für die nächsten Wochen? Schicken Sie sie mir einfach, ich trage sie gern für Sie ein.';
    return { subject, body: `${hello}\n\n${p.eventsWeek ? text : text.charAt(0).toUpperCase() + text.slice(1)}${bye}` };
  }
  const intro = running ? 'Ihre Zahlen dieser Woche (bis heute):' : 'Ihre Zahlen von letzter Woche:';
  const list = partnerLines(p)
    .map((line) => `- ${line}`)
    .join('\n');
  const small = p.savesWeek + p.vouchersWeek === 0 ? '\n\nWir starten gerade, die Zahlen wachsen mit jedem Partner.' : '';
  return { subject, body: `${hello}\n\n${intro}\n\n${list}${small}${bye}` };
}

/** The short WhatsApp/DM version (the outreach kit writes it informally). */
export function partnerShort(p: AdminPartnerWeek): string {
  const name = firstName(p);
  const events = `${fmt(p.eventsWeek)} ${p.eventsWeek === 1 ? 'Event' : 'Events'}`;
  return `Hi${name ? ` ${name}` : ''}, eure hyve-up-Woche: ${events}, ${fmt(p.viewsWeek)} Aufrufe, ${fmt(p.savesWeek)}× gemerkt, ${fmt(p.vouchersWeek)} Voucher. Schönen Montag!`;
}

/**
 * A wa.me link for German mobile numbers (015…, 016…, 017… or +49 1…); landlines get none, since
 * WhatsApp can't reach them.
 */
export function whatsappLink(phone: string | undefined, text: string): string | undefined {
  if (!phone) return undefined;
  let digits = phone.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  else if (digits.startsWith('00')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = `49${digits.slice(1)}`;
  if (!/^491[5-7]\d{7,10}$/.test(digits)) return undefined;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** "Fr., 4.12.2026, 22:00 Uhr" */
export function eventWhen(date: string, start?: string) {
  const [y, m, d] = date.split('-');
  const weekday = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'][new Date(`${date}T12:00:00Z`).getUTCDay()];
  return `${weekday}, ${Number(d)}.${Number(m)}.${y}${start ? `, ${start} Uhr` : ''}`;
}

/** The public organizer page that the welcome mail links to. */
export const organizerLink = (organizerId: string) => `https://hyveup.de/organizer/${encodeURIComponent(organizerId)}`;

/**
 * The welcome mail once a company's first event is live (outreach kit, `onboarding.md` §G), with the
 * note for the door staff (§H) below it when the event has a deal. "Sie"; signed by the team so
 * either founder can send it. No Instagram handle is stored, so the mail asks for it.
 */
export function welcomeMail(
  c: { organizerId: string; name: string; contactName?: string; status: VerificationStatus },
  w: AdminWelcome,
  phone: string,
): { subject: string; body: string } {
  const name = c.contactName?.trim().split(/\s+/)[0];
  const hello = name ? `Hallo ${name},` : `Hallo Team von ${c.name},`;
  const when = eventWhen(w.date, w.start);
  const parts = [
    hello,
    `Ihre Seite ist online: ${organizerLink(c.organizerId)} (Ihr Event: „${w.title}“, ${when}).` +
      (c.status === 'verified' ? ' Ihr Konto ist außerdem verifiziert, daher der lila Haken.' : ''),
  ];
  const deal = w.dealTitle && w.dealCode;
  if (deal) {
    parts.push(
      `So funktioniert der Deal an der Tür: Gäste tippen in der App auf „Voucher sichern“ und zeigen Ihnen den Code ${w.dealCode} auf dem Handy. Ein Hinweis für Ihr Team ist unten angehängt, gern ausdrucken oder in die Team-Gruppe schicken.`,
    );
  }
  parts.push(
    'Ab nächster Woche bekommen Sie montags eine kurze Mail mit Ihren Zahlen: wie oft Ihre Events gemerkt und wie viele Voucher gesichert wurden. Die Gesamtzahlen sehen Sie auch selbst in der App auf Ihrem Profil.',
    'Wenn wir Ihr Event in unseren Posts zeigen, markieren wir Sie gern. Wie heißt Ihr Instagram-Konto? Über einen Repost oder eine Story mit „Freigetränk mit hyve up“ freuen wir uns, Pflicht ist das nicht.',
    'Viele Grüße\nIhr hyve up Team',
  );
  if (deal) {
    const lines = [
      '---',
      `hyve up Deal: ${w.dealTitle}`,
      '',
      `Gäste zeigen in der App hyve up den Code ${w.dealCode} beim Event „${w.title}“ (${when}).`,
      `${w.dealTerms ? `Gilt: ${w.dealTerms.trim().replace(/\.?$/, '.')} ` : ''}Einmal pro Person.`,
      'Alkohol nur mit Altersnachweis wie sonst auch (Bier ab 16, Spirituosen ab 18).',
      'Bitte kurz mitzählen (Strichliste reicht), dann wissen wir beide, was der Deal bringt.',
      `Fragen: hyve up Team, ${phone}`,
    ];
    parts.push(lines.join('\n'));
  }
  return { subject: `${c.name} ist live auf hyve up`, body: parts.join('\n\n') };
}
