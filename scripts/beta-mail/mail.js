// The beta e-mail to the confirmed waitlist: texts from marketing/beta/announcement.md §1 (guests,
// "du") and §2 (organizers, "Sie"). Pure functions, tested in __tests__/beta-mail.test.ts; sending
// is in send.js. Plain CommonJS so the GitHub Action runs it with node, no build step.

const SITE = 'https://hyveup.de';
const PHONE = '+49 1521 0689361';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Checks the Action's inputs; returns the problems in plain English (empty = fine). */
function checkLinks({ appStore, play, replyTo }) {
  const problems = [];
  const https = (u) => /^https:\/\/[^\s"'<>]+$/.test(u || '');
  if (!play && !appStore) problems.push('at least one store link is needed');
  if (play && !(https(play) && /play\.google\.com\//.test(play))) problems.push('the Google Play link must be https://play.google.com/…');
  if (appStore && !(https(appStore) && /apps\.apple\.com\//.test(appStore))) problems.push('the App Store link must be https://apps.apple.com/…');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(replyTo || '')) problems.push('reply_to must be an e-mail address (replies to the beta e-mail go there)');
  return problems;
}

function unsubscribeUrl(token) {
  return `${SITE}/willkommen?abmelden=${encodeURIComponent(token)}`;
}

/**
 * One person's e-mail. `person`: { email, role: 'gast' | 'veranstalter', organization, token }.
 * `links`: { appStore, play, replyTo }. Without an App Store link the guest e-mail uses the
 * "Android only" line from announcement.md.
 */
function renderMail(person, links) {
  const abmelden = unsubscribeUrl(person.token);
  const parts = person.role === 'veranstalter' ? organizerParts(links) : guestParts(links);
  const text = [...parts.text, '', '---', ...parts.footerText(abmelden)].join('\n');
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>${esc(parts.subject)}</title></head>
<body style="margin:0;padding:0;background:#f5f3fa">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(parts.preheader)}</span>
<div style="max-width:560px;margin:0 auto;padding:24px 20px;font-family:Rubik,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#1a1a1a;background:#ffffff">
<p style="margin:0 0 16px;font-size:20px;font-weight:700;color:#620CF6">hyve up</p>
${parts.html}
<hr style="border:none;border-top:1px solid #e5e1ee;margin:24px 0 12px">
<p style="margin:0;font-size:13px;color:#666">${parts.footerHtml(abmelden)}</p>
</div></body></html>`;
  return {
    to: person.email,
    subject: parts.subject,
    text,
    html,
    replyTo: links.replyTo,
    unsubscribeUrl: abmelden,
  };
}

const button = (href, label) =>
  `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 18px;border-radius:999px;background:#620CF6;color:#ffffff;text-decoration:none;font-weight:600">${esc(label)}</a>`;
const paragraphs = (lines) => lines.map((l) => `<p style="margin:0 0 14px">${l}</p>`).join('\n');
const list = (items) =>
  `<ul style="margin:0 0 14px;padding-left:20px">${items.map((i) => `<li style="margin:0 0 6px">${esc(i)}</li>`).join('')}</ul>`;
const legal = `<a href="${SITE}/info/impressum" style="color:#666">Impressum</a> · <a href="${SITE}/info/datenschutz" style="color:#666">Datenschutz</a>`;

function guestParts({ appStore, play }) {
  const features = [
    'Auf einer Karte sehen, was heute und am Wochenende in München los ist: Partys, Konzerte, Workshops, Sport.',
    'Events merken und dich vorher erinnern lassen.',
    'Deals einlösen, die es nur in der App gibt, zum Beispiel ein Freigetränk oder 2 für 1 bei unseren Partnern. Code an der Tür zeigen, fertig.',
  ];
  const both = Boolean(appStore && play);
  const intro = both
    ? 'du hast dich auf die Warteliste von hyve up gesetzt. Jetzt ist es so weit: Die App ist in der Beta, kostenlos im App Store und bei Google Play.'
    : appStore
      ? 'du hast dich auf die Warteliste von hyve up gesetzt. Jetzt ist es so weit: Die App ist in der Beta, kostenlos im App Store.'
      : 'du hast dich auf die Warteliste von hyve up gesetzt. Jetzt ist es so weit: Die App ist in der Beta, kostenlos bei Google Play.';
  const storeText = both
    ? [`App Store: ${appStore}`, `Google Play: ${play}`, 'Ohne Handy? Alles geht auch auf hyveup.de.']
    : appStore
      ? [`App Store: ${appStore}`, 'Für Android kommt die App in den nächsten Tagen; bis dahin geht alles auf hyveup.de.']
      : [`Bei Google Play: ${play}`, 'Fürs iPhone kommt die App in den nächsten Tagen; bis dahin geht alles auf hyveup.de.'];
  const storeHtml =
    (appStore ? button(appStore, 'App Store') : '') +
    (play ? button(play, 'Google Play') : '') +
    `<br><span style="font-size:14px;color:#555">${esc(storeText[storeText.length - 1])}</span>`;
  const beta =
    '„Beta“ heißt: Es sind noch nicht alle Locations dabei, und manches ist noch nicht perfekt. Genau da hilfst du uns. Wenn dir etwas fehlt oder nervt, antworte einfach auf diese E-Mail. Wir lesen alles, und wenn du Lust auf 15 Minuten Gespräch hast, schreib „Gespräch“ dazu.';
  const ps = 'PS: Auf Instagram zeigen wir jeden Donnerstag 5 Ideen fürs Wochenende: @hyveup.muc';
  return {
    subject: 'hyve up ist da (und du bist früh dran)',
    preheader: 'Die Karte für alles, was heute in München los ist. Jetzt in der Beta.',
    text: [
      'Hi,',
      '',
      intro,
      '',
      'Was du damit machen kannst:',
      ...features.map((f) => `- ${f}`),
      '',
      ...storeText,
      '',
      beta,
      '',
      'Viel Spaß beim Ausgehen',
      'Assylbek und Nisa von hyve up',
      '',
      ps,
    ],
    html: [
      paragraphs(['Hi,', esc(intro), '<strong>Was du damit machen kannst:</strong>']),
      list(features),
      `<p style="margin:0 0 14px">${storeHtml}</p>`,
      paragraphs([esc(beta), 'Viel Spaß beim Ausgehen<br>Assylbek und Nisa von hyve up', esc(ps)]),
    ].join('\n'),
    footerText: (abmelden) => [
      'Du bekommst diese E-Mail, weil du dich auf hyveup.de/willkommen für die Warteliste angemeldet hast. Wir schreiben dir nur noch einmal: zum großen Start im April.',
      `Abmelden: ${abmelden}`,
      `Impressum: ${SITE}/info/impressum · Datenschutz: ${SITE}/info/datenschutz`,
    ],
    footerHtml: (abmelden) =>
      'Du bekommst diese E-Mail, weil du dich auf hyveup.de/willkommen für die Warteliste angemeldet hast. Wir schreiben dir nur noch einmal: zum großen Start im April.<br>' +
      `<a href="${esc(abmelden)}" style="color:#666">Abmelden</a> · ${legal}`,
  };
}

function organizerParts({ replyTo }) {
  const benefits = [
    'Ihre Events auf der Karte, die junge Leute in München öffnen, wenn sie entscheiden, wohin es heute geht. Für Gründungspartner kostenlos bis mindestens Ende 2027.',
    'Ein Deal, den Sie selbst festlegen (zum Beispiel Freigetränk bis 23 Uhr). Gäste zeigen den Code an der Tür, und Sie sehen in der App, wie oft er gesichert wurde.',
    'Zahlen zu Ihren Events: Aufrufe, Gemerkt, gesicherte Deals.',
  ];
  const start = `${SITE}/veranstalter`;
  const intro = 'Sie hatten sich auf unserer Warteliste für Veranstalter eingetragen. hyve up ist jetzt in der Beta, in den Stores und auf hyveup.de.';
  const check =
    'Wir prüfen neue Konten in der Regel innerhalb eines Werktags, dann erscheint der lila Haken an Ihren Events.';
  const personal = 'Lieber persönlich? Antworten Sie auf diese E-Mail; wir rufen gern an oder kommen vorbei.';
  const signature = ['Mit freundlichen Grüßen', 'Assylbek Bugybay', 'Gründer, hyve up', `${replyTo} · ${PHONE}`, SITE];
  return {
    subject: 'hyve up ist in der Beta: Ihre Events kostenlos auf der Karte',
    preheader: 'Konto anlegen, Event eintragen, Deal festlegen. Dauert 5 Minuten.',
    text: [
      'Guten Tag,',
      '',
      intro,
      '',
      'Was Sie davon haben:',
      ...benefits.map((b) => `- ${b}`),
      '',
      `Loslegen: ${start} (Konto anlegen, Event eintragen, fertig). ${check}`,
      '',
      personal,
      '',
      ...signature,
    ],
    html: [
      paragraphs(['Guten Tag,', esc(intro), '<strong>Was Sie davon haben:</strong>']),
      list(benefits),
      `<p style="margin:0 0 14px">${button(start, 'Jetzt loslegen')}<br><span style="font-size:14px;color:#555">Konto anlegen, Event eintragen, fertig. ${esc(check)}</span></p>`,
      paragraphs([esc(personal), signature.map(esc).join('<br>')]),
    ].join('\n'),
    footerText: (abmelden) => [
      'Sie erhalten diese E-Mail, weil Sie sich auf hyveup.de/willkommen eingetragen haben. Wir schreiben Ihnen nur noch einmal: zum Start im April.',
      `Abmelden: ${abmelden}`,
      `Impressum: ${SITE}/info/impressum · Datenschutz: ${SITE}/info/datenschutz`,
    ],
    footerHtml: (abmelden) =>
      'Sie erhalten diese E-Mail, weil Sie sich auf hyveup.de/willkommen eingetragen haben. Wir schreiben Ihnen nur noch einmal: zum Start im April.<br>' +
      `<a href="${esc(abmelden)}" style="color:#666">Abmelden</a> · ${legal}`,
  };
}

/** The body Brevo's transactional API expects (POST https://api.brevo.com/v3/smtp/email). */
function brevoBody(mail, sender) {
  return {
    sender: { name: 'hyve up', email: sender },
    to: [{ email: mail.to }],
    replyTo: { email: mail.replyTo },
    subject: mail.subject,
    htmlContent: mail.html,
    textContent: mail.text,
    headers: { 'List-Unsubscribe': `<${mail.unsubscribeUrl}>` },
    tags: ['beta-mail'],
  };
}

module.exports = { checkLinks, renderMail, brevoBody, unsubscribeUrl };
