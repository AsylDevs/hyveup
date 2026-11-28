// Sends the beta e-mail to the confirmed waitlist (marketing/beta/README.md, way A). Run by the
// GitHub Action "Beta mail" (.github/workflows/beta-mail.yml); the cloud workspace of the nightly
// runs can't reach supabase.co. Modes:
//   preview  counts who waits and writes both e-mails to OUT_DIR (default beta-mail-preview/); sends nothing
//   test     sends both e-mails (guest and organizer) to the two owner addresses only
//   send     sends to up to LIMIT people (at most 100 in 24 hours, enforced by the database) and
//            marks each one after Brevo accepted it; needs CONFIRM="send beta mail"
// Env: SUPABASE_URL, SUPABASE_SECRET_KEY (the Action fetches it with SUPABASE_ACCESS_TOKEN),
// MODE, LIMIT, APP_STORE_LINK, PLAY_LINK, REPLY_TO, CONFIRM, SENDER (SMTP_SENDER_EMAIL),
// BREVO_API_KEY, or SMTP_USER/SMTP_PASS (Brevo SMTP; nodemailer must be installed).

const fs = require('fs');
const path = require('path');
const { checkLinks, renderMail, brevoBody } = require('./mail');

const OWNERS = ['asylbekbug@gmail.com', 'nisa.cekmeci@gmail.com'];
const CONFIRM_PHRASE = 'send beta mail';
const SAMPLE_TOKEN = '00000000-0000-4000-8000-000000000000';

/**
 * deps: { rpc(name, args) -> result, send(mail) -> void, write(file, text), log(line) }.
 * Returns { sent, failed, status } and throws on refused input.
 */
async function run(options, deps) {
  const { mode, limit = 100, appStore = '', play = '', replyTo = '', confirm = '', outDir = 'beta-mail-preview' } = options;
  if (!['preview', 'test', 'send'].includes(mode)) throw new Error(`unknown mode "${mode}" (preview, test or send)`);
  const links = { appStore: appStore.trim(), play: play.trim(), replyTo: replyTo.trim() };
  const problems = checkLinks(links);
  if (problems.length) throw new Error(`not sent: ${problems.join('; ')}`);

  const status = await deps.rpc('beta_mail_status', {});
  deps.log(
    `Waiting: ${status.waiting_guests} guests, ${status.waiting_organizers} organizers. ` +
      `Already sent: ${status.sent} (${status.sent_last_24h} in the last 24 hours).`,
  );

  const samples = [
    { email: OWNERS[0], role: 'gast', organization: null, token: SAMPLE_TOKEN },
    { email: OWNERS[0], role: 'veranstalter', organization: 'Beispiel', token: SAMPLE_TOKEN },
  ];

  if (mode === 'preview') {
    for (const person of samples) {
      const mail = renderMail(person, links);
      deps.write(path.join(outDir, `${person.role}.html`), mail.html);
      deps.write(path.join(outDir, `${person.role}.txt`), `Betreff: ${mail.subject}\n\n${mail.text}\n`);
    }
    deps.log(`Preview written to ${outDir}/ (gast and veranstalter, .html and .txt). Nothing sent.`);
    return { sent: 0, failed: 0, status };
  }

  if (mode === 'test') {
    let sent = 0;
    for (const person of samples) {
      for (const owner of OWNERS) {
        const mail = renderMail({ ...person, email: owner }, links);
        await deps.send({ ...mail, subject: `[Test] ${mail.subject}` });
        sent += 1;
      }
    }
    deps.log(`Test: ${sent} e-mails sent to ${OWNERS.join(' and ')} only.`);
    return { sent, failed: 0, status };
  }

  if (confirm.trim().toLowerCase() !== CONFIRM_PHRASE) throw new Error(`not sent: type "${CONFIRM_PHRASE}" to confirm`);
  const wanted = Math.max(0, Math.min(100, Number(limit) || 0));
  const people = await deps.rpc('beta_mail_recipients', { p_limit: wanted });
  if (!people.length) {
    deps.log(
      status.waiting_guests + status.waiting_organizers > 0
        ? 'Nobody to send to right now: 100 went out in the last 24 hours. Start it again tomorrow.'
        : 'Nobody left: every confirmed address has the beta e-mail.',
    );
    return { sent: 0, failed: 0, status };
  }
  let sent = 0;
  let failed = 0;
  for (const person of people) {
    try {
      await deps.send(renderMail(person, links));
    } catch (error) {
      failed += 1;
      deps.log(`Stopped: the e-mail service refused an e-mail (${String(error.message || error).slice(0, 200)}).`);
      break; // a refusal usually means a limit or a sender problem; the rest waits for the next start
    }
    // Brevo took it; mark it so a second start never sends twice. A false here means the person
    // unsubscribed in the last seconds, which is fine.
    await deps.rpc('beta_mail_mark_sent', { p_token: person.token });
    sent += 1;
  }
  const left = status.waiting_guests + status.waiting_organizers - sent;
  deps.log(`Sent: ${sent}. Still waiting: ${left}.${left > 0 ? ' Start it again tomorrow for the rest.' : ''}`);
  return { sent, failed, status };
}

// ---------- Real connections (only in the Action) ----------

function supabaseRpc(url, key) {
  return async (name, args) => {
    const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(args),
    });
    const body = await response.text();
    if (!response.ok) throw new Error(`database function ${name}: HTTP ${response.status} ${body.slice(0, 200)}`);
    return body ? JSON.parse(body) : null;
  };
}

function mailSender(env) {
  const sender = env.SENDER;
  if (!sender) throw new Error('SMTP_SENDER_EMAIL is not set');
  if (env.BREVO_API_KEY) {
    return async (mail) => {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(brevoBody(mail, sender)),
      });
      if (!response.ok) throw new Error(`Brevo answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
    };
  }
  if (!env.SMTP_USER || !env.SMTP_PASS) throw new Error('neither BREVO_API_KEY nor SMTP_USER/SMTP_PASS is set');
  const nodemailer = require('nodemailer');
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST || 'smtp-relay.brevo.com',
    port: Number(env.SMTP_PORT || 587),
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  return async (mail) => {
    await transport.sendMail({
      from: { name: 'hyve up', address: sender },
      to: mail.to,
      replyTo: mail.replyTo,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      headers: { 'List-Unsubscribe': `<${mail.unsubscribeUrl}>` },
    });
  };
}

async function main(env) {
  const mode = env.MODE || 'preview';
  const deps = {
    rpc: supabaseRpc(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY),
    send: mode === 'preview' ? async () => {} : mailSender(env),
    write: (file, text) => {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
    },
    log: (line) => {
      console.log(line);
      if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, `${line}\n\n`);
    },
  };
  const result = await run(
    {
      mode,
      limit: env.LIMIT,
      appStore: env.APP_STORE_LINK || '',
      play: env.PLAY_LINK || '',
      replyTo: env.REPLY_TO || '',
      confirm: env.CONFIRM || '',
      outDir: env.OUT_DIR || 'beta-mail-preview',
    },
    deps,
  );
  if (result.failed) process.exitCode = 1;
}

if (require.main === module) {
  main(process.env).catch((error) => {
    console.error(`::error title=Beta mail::${String(error.message || error)}`);
    process.exitCode = 1;
  });
}

module.exports = { run, OWNERS, CONFIRM_PHRASE };
