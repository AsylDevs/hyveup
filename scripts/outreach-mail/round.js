// Reads the written-out mails of a round file (marketing/outreach/round-8.md) and prints the
// dispatch request for the "Outreach mail" workflow, so a growth run sends exactly the text that
// was checked, without copying it by hand:
//
//   node scripts/outreach-mail/round.js marketing/outreach/round-8.md info@luise-kultur.de --mode send \
//     | gh api repos/AsylDevs/hyveup/actions/workflows/outreach-mail.yml/dispatches --input -
//
// Options: --follow-up (the follow-up to that address instead of the first mail; no attachment),
// --mode test|send (default test), --apps-live (the apps are in both stores: swaps the sentence
// "die Apps folgen in diesen Wochen"), --list (one line per mail: day, kind, address, organizer).
// Sends nothing itself; the workflow still checks the sent log, TUM and the confirm phrase.
'use strict';

const fs = require('fs');
const { CONFIRM_PHRASE } = require('./send');

const EMAIL = /[^\s@·,;<>()]+@[^\s@·,;<>()]+\.[a-z]{2,}/i;
const APPS_SOON_DE = 'die Apps folgen in diesen Wochen.';
const APPS_LIVE_DE = 'die Apps gibt es seit Januar für iPhone und Android.';
const APPS_SOON_EN = 'the iPhone and Android apps follow in the next weeks.';
const APPS_LIVE_EN = 'the iPhone and Android apps are out since January.';

/** Every mail in a round file: { kind: 'first'|'follow-up', day, name, to, subject, body, variant, lang }. */
function parseRound(text) {
  const mails = [];
  const sections = text.split(/^### /m).slice(1);
  for (const section of sections) {
    const heading = section.split('\n', 1)[0];
    const email = heading.match(EMAIL);
    const block = section.match(/```\n([\s\S]*?)\n```/);
    if (!email || !block) continue;
    const variant = (heading.match(/One-Pager (v\d)/) || [])[1] || '';
    const parts = heading.split(' · ').map((p) => p.trim());
    const dayFirst = /^(Mo|Di|Mi|Do|Fr|Sa|So) \d/.test(parts[0]);
    const subject = (section.match(/^\*\*Betreff:\*\* (.+)$/m) || [])[1] || '';
    mails.push({
      kind: variant ? 'first' : 'follow-up',
      day: dayFirst ? parts[0] : '',
      name: dayFirst ? parts[1] : parts[0],
      to: email[0],
      subject: subject.trim(),
      body: block[1].trim(),
      variant,
      lang: /one_pager_lang=en/.test(heading) ? 'en' : 'de',
    });
  }
  // A follow-up without its own subject answers the first mail: "Re: " + its subject.
  for (const mail of mails) {
    if (mail.subject) continue;
    const first = mails.find((m) => m.kind === 'first' && m.to.toLowerCase() === mail.to.toLowerCase());
    if (first) mail.subject = `Re: ${first.subject}`;
  }
  // The first mails' send days come from the plan table ("| Do 7.1. | … | Name (v1) … |").
  for (const row of text.split('\n').filter((l) => /^\| (Mo|Di|Mi|Do|Fr|Sa|So) \d+\.\d+\. \|/.test(l))) {
    const cells = row.split('|').map((c) => c.trim());
    for (const mail of mails) if (mail.kind === 'first' && !mail.day && cells[3] && cells[3].includes(`${mail.name} (`)) mail.day = cells[1];
  }
  return mails;
}

/** The workflow_dispatch request body for one mail. */
function dispatchRequest(mail, { mode = 'test', appsLive = false } = {}) {
  if (!['test', 'send'].includes(mode)) throw new Error(`unknown mode "${mode}" (test or send)`);
  let body = mail.body;
  if (appsLive) body = body.replace(APPS_SOON_DE, APPS_LIVE_DE).replace(APPS_SOON_EN, APPS_LIVE_EN);
  const inputs = { mode, to: mail.to, subject: mail.subject, body, attach_one_pager: mail.kind === 'first' ? 'true' : 'false' };
  if (mail.kind === 'first') {
    inputs.one_pager_lang = mail.lang;
    inputs.one_pager_variant = mail.variant;
  }
  if (mode === 'send') inputs.confirm = CONFIRM_PHRASE;
  return { ref: 'main', inputs };
}

function main(argv) {
  const [file, address] = argv.filter((a) => !a.startsWith('--') && !['test', 'send'].includes(a));
  if (!file) throw new Error('usage: round.js <round file> <address> [--follow-up] [--mode test|send] [--apps-live] | round.js <file> --list');
  const mails = parseRound(fs.readFileSync(file, 'utf8'));
  if (argv.includes('--list')) {
    for (const m of mails) console.log([m.day || '-', m.kind, m.to, m.name].join('\t'));
    return;
  }
  const kind = argv.includes('--follow-up') ? 'follow-up' : 'first';
  const found = mails.filter((m) => m.kind === kind && m.to.toLowerCase() === String(address || '').toLowerCase());
  if (found.length !== 1) throw new Error(`${found.length} ${kind} mails to ${address} in ${file}`);
  const modeAt = argv.indexOf('--mode');
  const mode = modeAt >= 0 ? argv[modeAt + 1] : 'test';
  process.stdout.write(JSON.stringify(dispatchRequest(found[0], { mode, appsLive: argv.includes('--apps-live') })));
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(String(error.message || error));
    process.exitCode = 1;
  }
}

module.exports = { parseRound, dispatchRequest, APPS_LIVE_DE };
