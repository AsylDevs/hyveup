// Sends one organizer outreach e-mail from partner@hyveup.de through Brevo
// (.github/workflows/outreach-mail.yml, started by the growth run or by hand).
// The Gmail connector can only send as asylbekbug@gmail.com, so outreach goes this way instead.
// A blind copy goes to partner@hyveup.de, which Forward Email passes on to the owner's Gmail, so
// every sent mail shows up there; replies go to partner@hyveup.de and land there too.
//
// Modes:
//   test  sends the mail to asylbekbug@gmail.com only (subject starts with "[TEST] ")
//   send  sends it to `to`; `confirm` must say "send outreach"
// Refuses: more than one recipient, TUM addresses, and anyone the sent log marks as declined or
// replied (they are never contacted automatically again). One exception (owner, 2026-12-24):
// THANK_YOU=true sends one short thank-you without attachment to an organizer whose log row says
// "YES". Replies with questions, conditions or anything else stay with the owner.
'use strict';

const fs = require('fs');
const path = require('path');

const SENDER = { name: 'Assylbek Bugybay · hyve up', email: 'partner@hyveup.de' };
const OWNER = 'asylbekbug@gmail.com';
const CONFIRM_PHRASE = 'send outreach';
const ROOT = path.resolve(__dirname, '..', '..');
const SENT_LOG = path.join(ROOT, 'marketing', 'outreach', 'sent-log.md');
// The designs of the visuals experiment (marketing/outreach/experiments.md); v1 is the default.
const OUTREACH = path.join(ROOT, 'marketing', 'outreach');
const ONE_PAGER = {
  v1: { de: path.join(OUTREACH, 'one-pager.pdf'), en: path.join(OUTREACH, 'one-pager-en.pdf') },
  v2: { de: path.join(OUTREACH, 'visuals', 'v2.pdf'), en: path.join(OUTREACH, 'visuals', 'v2-en.pdf') },
};
const THANK_YOU_MAX = 700;
const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i;

/** Addresses the sent log marks as declined or replied (lower case). */
function blockedAddresses(log) {
  const blocked = new Set();
  for (const line of log.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 8) continue;
    const address = cells[3];
    const status = cells[7].toLowerCase();
    if (EMAIL.test(address) && (status.startsWith('declined') || status.startsWith('replied'))) blocked.add(address.toLowerCase());
  }
  return blocked;
}

/**
 * Why this address can't get a thank-you, or '' when it can. It needs a "replied: … YES" row that
 * names the address (as the logged address or in the status, for a colleague who answered), no
 * "declined" row and no "thank-you" row for that organizer yet.
 */
function thankYouProblem(log, address) {
  const rows = log.split('\n').map((line) => line.split('|').map((c) => c.trim())).filter((cells) => cells.length >= 8);
  const wanted = address.toLowerCase();
  const names = (text) => (text.toLowerCase().match(/[^\s@,;:<>()"*]+@[^\s@,;:<>()"*]+\.[a-z]{2,}/g) || []).includes(wanted);
  const yes = rows.find((c) => /^replied/i.test(c[7]) && /\bYES\b/.test(c[7]) && (names(c[3]) || names(c[7])));
  if (!yes) return 'has no "replied: … YES" row in the sent log';
  const same = rows.filter((c) => c[2] === yes[2]);
  if (same.some((c) => /^declined/i.test(c[7]))) return 'declined (sent log)';
  if (same.some((c) => c[5].toLowerCase() === 'thank-you')) return 'already got a thank-you (sent log)';
  return '';
}

function isTum(address) {
  const domain = address.split('@')[1].toLowerCase();
  return domain === 'tum.de' || domain.endsWith('.tum.de') || /(^|[.-])tumi?([.-]|$)/.test(domain.split('.').slice(0, -1).join('.'));
}

/**
 * Checks the input and builds the Brevo request body. Throws with a plain reason on refused input.
 * options: { mode, to, subject, body, attachOnePager, onePagerLang ('de' or 'en'),
 * onePagerVariant ('v1' or 'v2'), thankYou, confirm }; deps: { sentLog, onePager(lang, variant) }
 */
function buildMail(options, deps) {
  const mode = (options.mode || '').trim();
  if (!['test', 'send'].includes(mode)) throw new Error(`unknown mode "${mode}" (test or send)`);
  const to = (options.to || '').trim();
  const subject = (options.subject || '').trim();
  const text = (options.body || '').replace(/\r\n/g, '\n').trim();
  if (!EMAIL.test(to)) throw new Error('`to` must be exactly one e-mail address');
  if (!subject) throw new Error('subject is empty');
  if (text.length < 40) throw new Error('body is empty or too short');
  if (isTum(to)) throw new Error(`${to} is a TUM address; TUM is not contacted until the owner lifts that`);
  if (options.thankYou) {
    const problem = thankYouProblem(deps.sentLog, to);
    if (problem) throw new Error(`no thank-you: ${to} ${problem}`);
    if (options.attachOnePager) throw new Error('a thank-you goes out without an attachment');
    if (text.length > THANK_YOU_MAX) throw new Error(`a thank-you has at most ${THANK_YOU_MAX} characters; longer answers are the owner's`);
  } else if (blockedAddresses(deps.sentLog).has(to.toLowerCase())) throw new Error(`${to} declined or replied (sent log): never contacted automatically again`);
  const lang = (options.onePagerLang || 'de').trim() || 'de';
  if (!['de', 'en'].includes(lang)) throw new Error(`unknown one-pager language "${lang}" (de or en)`);
  const variant = (options.onePagerVariant || 'v1').trim() || 'v1';
  if (!Object.keys(ONE_PAGER).includes(variant)) throw new Error(`unknown one-pager variant "${variant}" (${Object.keys(ONE_PAGER).join(' or ')})`);
  if (mode === 'send' && (options.confirm || '').trim() !== CONFIRM_PHRASE) throw new Error(`for mode send, confirm must say "${CONFIRM_PHRASE}"`);

  const recipient = mode === 'test' ? OWNER : to;
  const mail = {
    sender: SENDER,
    to: [{ email: recipient }],
    replyTo: { email: SENDER.email, name: SENDER.name },
    subject: mode === 'test' ? `[TEST] ${subject}` : subject,
    textContent: mode === 'test' ? `(Test, would go to ${to})\n\n${text}` : text,
  };
  if (mode === 'send') mail.bcc = [{ email: SENDER.email }];
  if (options.attachOnePager) {
    const name = lang === 'en' ? 'hyve-up-one-pager-en.pdf' : 'hyve-up-one-pager.pdf';
    mail.attachment = [{ name, content: deps.onePager(lang, variant).toString('base64') }];
  }
  return { mail, recipient };
}

/** The same mail for SMTP (nodemailer). */
function smtpMessage(mail) {
  return {
    from: { name: mail.sender.name, address: mail.sender.email },
    to: mail.to.map((r) => r.email),
    bcc: mail.bcc ? mail.bcc.map((r) => r.email) : undefined,
    replyTo: mail.replyTo.email,
    subject: mail.subject,
    text: mail.textContent,
    attachments: mail.attachment
      ? mail.attachment.map((a) => ({ filename: a.name, content: Buffer.from(a.content, 'base64'), contentType: 'application/pdf' }))
      : undefined,
  };
}

async function main(env) {
  const options = {
    mode: env.MODE,
    to: env.TO,
    subject: env.SUBJECT,
    body: env.BODY,
    attachOnePager: env.ATTACH === 'true',
    onePagerLang: env.ONE_PAGER_LANG,
    onePagerVariant: env.ONE_PAGER_VARIANT,
    thankYou: env.THANK_YOU === 'true',
    confirm: env.CONFIRM,
  };
  const { mail, recipient } = buildMail(options, {
    sentLog: fs.readFileSync(SENT_LOG, 'utf8'),
    onePager: (lang, variant) => fs.readFileSync(ONE_PAGER[variant][lang]),
  });
  let id = '';
  if (env.BREVO_API_KEY) {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(mail),
    });
    const answer = await response.text();
    if (!response.ok) throw new Error(`Brevo answered ${response.status}: ${answer.slice(0, 200)}`);
    try {
      id = JSON.parse(answer).messageId || '';
    } catch {
      // keep the empty id
    }
  } else {
    if (!env.SMTP_USER || !env.SMTP_PASS) throw new Error('neither BREVO_API_KEY nor SMTP_USER/SMTP_PASS is set');
    const nodemailer = require('nodemailer');
    const transport = nodemailer.createTransport({
      host: env.SMTP_HOST || 'smtp-relay.brevo.com',
      port: Number(env.SMTP_PORT || 587),
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
    const info = await transport.sendMail(smtpMessage(mail));
    id = info.messageId || '';
  }
  const attached = options.attachOnePager ? ` [one-pager ${options.onePagerVariant || 'v1'} ${options.onePagerLang || 'de'}]` : '';
  const line = `Sent (${options.mode}) to ${recipient} from ${SENDER.email}: "${mail.subject}"${attached} ${id}`;
  console.log(`::notice title=Outreach mail::${line}`);
  if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, `${line}\n`);
}

if (require.main === module) {
  main(process.env).catch((error) => {
    console.error(`::error title=Outreach mail::${String(error.message || error)}`);
    process.exitCode = 1;
  });
}

module.exports = { ONE_PAGER, buildMail, smtpMessage, blockedAddresses, thankYouProblem, isTum, SENDER, CONFIRM_PHRASE };
