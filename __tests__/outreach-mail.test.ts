import { describe, expect, it } from '@jest/globals';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { buildMail, smtpMessage, blockedAddresses, isTum, CONFIRM_PHRASE } = require('../scripts/outreach-mail/send');

const log = `| Date | Organizer | Address | Round | Type | Gmail thread id | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-18 | Feierwerk | kultur@feierwerk.de | 1 | first | x | follow-up sent |
| 2026-11-18 | Lost Weekend | lostweekendteam@gmail.com | 1 | first | x | replied: auto-reply, stop |
| 2026-11-18 | dipinto di blu | kontakt@dipintodiblu.de | 1 | first | x | declined 19.11., never contact again |`;

const deps = { sentLog: log, onePager: () => Buffer.from('%PDF-1.4 test') };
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
