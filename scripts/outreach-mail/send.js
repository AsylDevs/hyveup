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
// replied (they are never contacted automatically again).
'use strict';

const fs = require('fs');
const path = require('path');

const SENDER = { name: 'Assylbek Bugybay · hyve up', email: 'partner@hyveup.de' };
const OWNER = 'asylbekbug@gmail.com';
const CONFIRM_PHRASE = 'send outreach';
const ROOT = path.resolve(__dirname, '..', '..');
const SENT_LOG = path.join(ROOT, 'marketing', 'outreach', 'sent-log.md');
const ONE_PAGER = {
  de: path.join(ROOT, 'marketing', 'outreach', 'one-pager.pdf'),
  en: path.join(ROOT, 'marketing', 'outreach', 'one-pager-en.pdf'),
};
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

function isTum(address) {
  const domain = address.split('@')[1].toLowerCase();
  return domain === 'tum.de' || domain.endsWith('.tum.de') || /(^|[.-])tumi?([.-]|$)/.test(domain.split('.').slice(0, -1).join('.'));
}

/**
 * Checks the input and builds the Brevo request body. Throws with a plain reason on refused input.
 * options: { mode, to, subject, body, attachOnePager, onePagerLang ('de' or 'en'), confirm };
 * deps: { sentLog, onePager(lang) }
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
  if (blockedAddresses(deps.sentLog).has(to.toLowerCase())) throw new Error(`${to} declined or replied (sent log): never contacted automatically again`);
  const lang = (options.onePagerLang || 'de').trim() || 'de';
  if (!['de', 'en'].includes(lang)) throw new Error(`unknown one-pager language "${lang}" (de or en)`);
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
    mail.attachment = [{ name, content: deps.onePager(lang).toString('base64') }];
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
    confirm: env.CONFIRM,
  };
  const { mail, recipient } = buildMail(options, {
    sentLog: fs.readFileSync(SENT_LOG, 'utf8'),
    onePager: (lang) => fs.readFileSync(ONE_PAGER[lang]),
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
  const line = `Sent (${options.mode}) to ${recipient} from ${SENDER.email}: "${mail.subject}" ${id}`;
  console.log(`::notice title=Outreach mail::${line}`);
  if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, `${line}\n`);
}

if (require.main === module) {
  main(process.env).catch((error) => {
    console.error(`::error title=Outreach mail::${String(error.message || error)}`);
    process.exitCode = 1;
  });
}

module.exports = { buildMail, smtpMessage, blockedAddresses, isTum, SENDER, CONFIRM_PHRASE };
