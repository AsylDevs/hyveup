import { describe, expect, it, jest } from '@jest/globals';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ONE_PAGER, buildMail, smtpMessage, blockedAddresses, isTum, CONFIRM_PHRASE } = require('../scripts/outreach-mail/send');

const log = `| Date | Organizer | Address | Round | Type | Gmail thread id | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-18 | Feierwerk | kultur@feierwerk.de | 1 | first | x | follow-up sent |
| 2026-11-18 | Lost Weekend | lostweekendteam@gmail.com | 1 | first | x | replied: auto-reply, stop |
| 2026-11-18 | dipinto di blu | kontakt@dipintodiblu.de | 1 | first | x | declined 19.11., never contact again |`;

const deps = { sentLog: log, onePager: (lang?: string, variant?: string) => Buffer.from(`%PDF-1.4 test ${lang} ${variant}`) };
const body = 'Hallo Team,\n\nkurze Frage zu euren Events in München.\n\nViele Grüße\nAssylbek\npartner@hyveup.de';
const base = { mode: 'send', to: 'info@bar.de', subject: 'hyve up', body, confirm: CONFIRM_PHRASE };

describe('outreach mail', () => {
  it('sends from partner@hyveup.de with a copy to it and replies to it', () => {
    const { mail, recipient } = buildMail(base, deps);
    expect(recipient).toBe('info@bar.de');
    expect(mail.sender.email).toBe('partner@hyveup.de');
    expect(mail.replyTo.email).toBe('partner@hyveup.de');
    expect(mail.bcc).toEqual([{ email: 'partner@hyveup.de' }]);
    expect(mail.textContent).toBe(body);
    expect(mail.attachment).toBeUndefined();
  });

  it('attaches the one-pager when asked', () => {
    const { mail } = buildMail({ ...base, attachOnePager: true }, deps);
    expect(mail.attachment[0].name).toBe('hyve-up-one-pager.pdf');
    expect(Buffer.from(mail.attachment[0].content, 'base64').toString()).toContain('%PDF');
  });

  it('attaches the English one-pager for English mails', () => {
    const { mail } = buildMail({ ...base, attachOnePager: true, onePagerLang: 'en' }, deps);
    expect(mail.attachment[0].name).toBe('hyve-up-one-pager-en.pdf');
    expect(Buffer.from(mail.attachment[0].content, 'base64').toString()).toContain('test en');
    expect(() => buildMail({ ...base, attachOnePager: true, onePagerLang: 'fr' }, deps)).toThrow(/de or en/);
  });

  it('attaches the one-pager design of the experiment, v1 unless told otherwise', () => {
    const attached = (options: object) =>
      Buffer.from(buildMail({ ...base, attachOnePager: true, ...options }, deps).mail.attachment[0].content, 'base64').toString();
    expect(attached({})).toContain('test de v1');
    expect(attached({ onePagerVariant: 'v2', onePagerLang: 'en' })).toContain('test en v2');
    expect(() => attached({ onePagerVariant: 'v9' })).toThrow(/variant/);
    // Every design the workflow offers exists as a PDF in both languages.
    const fs = jest.requireActual<typeof import('fs')>('fs');
    const workflow = fs.readFileSync('.github/workflows/outreach-mail.yml', 'utf8');
    expect(workflow).toContain(`options: [${Object.keys(ONE_PAGER).join(', ')}]`);
    for (const files of Object.values(ONE_PAGER) as { de: string; en: string }[]) {
      for (const file of [files.de, files.en]) expect(fs.readFileSync(file).subarray(0, 4).toString()).toBe('%PDF');
    }
  });

  it('refuses an organizer whose sent-log status is "replied: …"', () => {
    const replied = '| 2026-11-29 | X | hello@singcircle.de | 4 | first | 1 | replied: 29.11. (asks what is expected) |';
    expect(() => buildMail({ ...base, to: 'hello@singcircle.de' }, { ...deps, sentLog: replied })).toThrow(/replied/);
  });

  it('sends one short thank-you to an organizer who said yes, and nothing else', () => {
    const row = (name: string, address: string, type: string, status: string) => `| 2026-12-09 | ${name} | ${address} | 4 | ${type} | 1 | ${status} |`;
    const sentLog = [
      row('Club', 'info@club.de', 'first', 'replied: **YES 9.12.** (Eva, eva@club.de: "Gerne!")'),
      row('Improv', 'info@improv.de', 'first', 'replied: 6.12. (yes in principle, asks three questions)'),
      row('Bar', 'info@thanked.de', 'first', 'replied: **YES 9.12.**'),
      row('Bar', 'info@thanked.de', 'thank-you', 'sent'),
      row('Studio', 'info@studio.de', 'first', 'replied: **YES 9.12.**'),
      row('Studio', 'info@studio.de', 'follow-up', 'declined 12.12.'),
    ].join('\n');
    const thanks = (options: object) => buildMail({ ...base, thankYou: true, ...options }, { ...deps, sentLog });
    expect(thanks({ to: 'info@club.de' }).recipient).toBe('info@club.de');
    expect(thanks({ to: 'Eva@club.de' }).recipient).toBe('Eva@club.de');
    expect(() => buildMail({ ...base, to: 'info@club.de' }, { ...deps, sentLog })).toThrow(/replied/);
    expect(() => thanks({ to: 'info@improv.de' })).toThrow(/YES/);
    expect(() => thanks({ to: 'info@stranger.de' })).toThrow(/YES/);
    expect(() => thanks({ to: 'info@thanked.de' })).toThrow(/already/);
    expect(() => thanks({ to: 'info@studio.de' })).toThrow(/declined/);
    expect(() => thanks({ to: 'info@club.de', attachOnePager: true })).toThrow(/attachment/);
    expect(() => thanks({ to: 'info@club.de', body: 'a'.repeat(701) })).toThrow(/at most/);
    expect(() => thanks({ to: 'info@club.de', confirm: '' })).toThrow(/confirm/);
  });

  it('test mode goes to the owner only', () => {
    const { mail, recipient } = buildMail({ ...base, mode: 'test', confirm: '' }, deps);
    expect(recipient).toBe('asylbekbug@gmail.com');
    expect(mail.to).toEqual([{ email: 'asylbekbug@gmail.com' }]);
    expect(mail.subject).toBe('[TEST] hyve up');
    expect(mail.bcc).toBeUndefined();
  });

  it('refuses without the confirm phrase, several recipients, TUM and blocked addresses', () => {
    expect(() => buildMail({ ...base, confirm: '' }, deps)).toThrow(/confirm/);
    expect(() => buildMail({ ...base, to: 'a@bar.de, b@bar.de' }, deps)).toThrow(/exactly one/);
    expect(() => buildMail({ ...base, to: 'fs@mpi.tum.de' }, deps)).toThrow(/TUM/);
    expect(() => buildMail({ ...base, to: 'Kontakt@dipintodiblu.de' }, deps)).toThrow(/declined or replied/);
    expect(() => buildMail({ ...base, to: 'lostweekendteam@gmail.com' }, deps)).toThrow(/declined or replied/);
    expect(() => buildMail({ ...base, body: 'kurz' }, deps)).toThrow(/body/);
    expect(() => buildMail({ ...base, mode: 'blast' }, deps)).toThrow(/mode/);
  });

  it('builds the same mail for SMTP', () => {
    const smtp = smtpMessage(buildMail({ ...base, attachOnePager: true }, deps).mail);
    expect(smtp.from).toEqual({ name: 'Assylbek Bugybay · hyve up', address: 'partner@hyveup.de' });
    expect(smtp.to).toEqual(['info@bar.de']);
    expect(smtp.bcc).toEqual(['partner@hyveup.de']);
    expect(smtp.attachments[0].filename).toBe('hyve-up-one-pager.pdf');
  });

  it('reads the block list from the sent log', () => {
    expect([...blockedAddresses(log)].sort()).toEqual(['kontakt@dipintodiblu.de', 'lostweekendteam@gmail.com']);
    expect(isTum('info@tum.de')).toBe(true);
    expect(isTum('hello@tumi-muenchen.de')).toBe(true);
    expect(isTum('info@autumn-bar.de')).toBe(false);
  });
});
