import { describe, expect, it } from '@jest/globals';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { checkLinks, renderMail, brevoBody } = require('../scripts/beta-mail/mail');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { run, OWNERS } = require('../scripts/beta-mail/send');

const links = {
  appStore: 'https://apps.apple.com/de/app/hyve-up/id123',
  play: 'https://play.google.com/store/apps/details?id=de.hyveup.app',
  replyTo: 'partner@hyveup.de',
};
const token = '11111111-2222-4333-8444-555555555555';
const guest = { email: 'lena@example.com', role: 'gast', organization: null, token };
const organizer = { email: 'club@example.com', role: 'veranstalter', organization: 'Club <N>', token };

type Mail = { to: string; subject: string; text: string; html: string; replyTo: string; unsubscribeUrl: string };

function fakeDeps(people: { email: string; role: string; organization: string | null; token: string }[], failAt = -1) {
  const sent: Mail[] = [];
  const marked: string[] = [];
  const files: Record<string, string> = {};
  const lines: string[] = [];
  const deps = {
    rpc: async (name: string, args: Record<string, unknown>) => {
      if (name === 'beta_mail_status')
        return { waiting_guests: people.filter((p) => p.role === 'gast').length, waiting_organizers: people.filter((p) => p.role !== 'gast').length, sent: 0, sent_last_24h: 0 };
      if (name === 'beta_mail_recipients') return people.slice(0, args.p_limit as number);
      if (name === 'beta_mail_mark_sent') {
        marked.push(args.p_token as string);
        return true;
      }
      throw new Error(name);
    },
    send: async (mail: Mail) => {
      if (sent.length === failAt) throw new Error('Brevo answered 429');
      sent.push(mail);
    },
    write: (file: string, text: string) => {
      files[file] = text;
    },
    log: (line: string) => {
      lines.push(line);
    },
  };
  return { deps, sent, marked, files, lines };
}

describe('beta mail texts', () => {
  it('writes the guest e-mail with both store links and the own unsubscribe link', () => {
    const mail = renderMail(guest, links);
    expect(mail.to).toBe('lena@example.com');
    expect(mail.subject).toBe('hyve up ist da (und du bist früh dran)');
    expect(mail.unsubscribeUrl).toBe(`https://hyveup.de/willkommen?abmelden=${token}`);
    for (const body of [mail.text, mail.html]) {
      expect(body).toContain(links.play);
      expect(body).toContain('apps.apple.com/de/app/hyve-up/id123');
      expect(body).toContain(`abmelden=${token}`);
      expect(body).toContain('nur noch einmal: zum großen Start im April');
      expect(body).toContain('https://hyveup.de/info/impressum');
    }
    expect(mail.text).not.toMatch(/\[|<[a-z]/); // no placeholders, no HTML in the plain text
  });

  it('uses the "Android only" line without an App Store link', () => {
    const mail = renderMail(guest, { ...links, appStore: '' });
    expect(mail.text).toContain('Bei Google Play:');
    expect(mail.text).toContain('Fürs iPhone kommt die App in den nächsten Tagen');
    expect(mail.html).not.toContain('App Store');
  });

  it('writes the organizer e-mail with "Sie", the signature and escaped HTML', () => {
    const mail = renderMail(organizer, links);
    expect(mail.subject).toBe('hyve up ist in der Beta: Ihre Events kostenlos auf der Karte');
    expect(mail.text).toContain('kostenlos bis mindestens Ende 2027');
    expect(mail.text).toContain('https://hyveup.de/veranstalter');
    expect(mail.text).toContain('partner@hyveup.de · +49 1521 0689361');
    expect(mail.text).not.toMatch(/\bdu\b|\bdir\b/);
    expect(mail.html).not.toContain('<N>');
  });

  it('builds the Brevo request with reply-to and the unsubscribe header', () => {
    const body = brevoBody(renderMail(guest, links), 'noreply@hyveup.de');
    expect(body.sender).toEqual({ name: 'hyve up', email: 'noreply@hyveup.de' });
    expect(body.replyTo).toEqual({ email: 'partner@hyveup.de' });
    expect(body.headers['List-Unsubscribe']).toBe(`<https://hyveup.de/willkommen?abmelden=${token}>`);
  });

  it('checks the store links and the reply address', () => {
    expect(checkLinks(links)).toEqual([]);
    expect(checkLinks({ ...links, appStore: '', play: '' })).toHaveLength(1);
    expect(checkLinks({ ...links, play: 'https://example.com/app' })).toHaveLength(1);
    expect(checkLinks({ ...links, replyTo: '' })).toHaveLength(1);
  });
});

describe('beta mail sending', () => {
  const people = Array.from({ length: 5 }, (_, i) => ({ ...guest, email: `p${i}@example.com`, token: `t${i}` }));
  const base = { ...links, confirm: 'send beta mail' };

  it('previews without sending', async () => {
    const f = fakeDeps(people);
    await run({ ...base, mode: 'preview', outDir: 'out' }, f.deps);
    expect(f.sent).toHaveLength(0);
    expect(Object.keys(f.files).sort()).toEqual(['out/gast.html', 'out/gast.txt', 'out/veranstalter.html', 'out/veranstalter.txt']);
  });

  it('sends test e-mails to the two owner addresses only', async () => {
    const f = fakeDeps(people);
    await run({ ...base, mode: 'test' }, f.deps);
    expect(new Set(f.sent.map((m) => m.to))).toEqual(new Set(OWNERS));
    expect(f.sent).toHaveLength(4);
    expect(f.sent.every((m) => m.subject.startsWith('[Test] '))).toBe(true);
    expect(f.marked).toHaveLength(0);
  });

  it('refuses to send without the confirmation or with a bad link', async () => {
    const f = fakeDeps(people);
    await expect(run({ ...base, mode: 'send', confirm: 'ja' }, f.deps)).rejects.toThrow('send beta mail');
    await expect(run({ ...base, mode: 'send', play: 'http://x' }, f.deps)).rejects.toThrow('Google Play');
    expect(f.sent).toHaveLength(0);
  });

  it('sends up to the limit and marks each person after the send', async () => {
    const f = fakeDeps(people);
    const result = await run({ ...base, mode: 'send', limit: 3 }, f.deps);
    expect(result.sent).toBe(3);
    expect(f.sent.map((m) => m.to)).toEqual(['p0@example.com', 'p1@example.com', 'p2@example.com']);
    expect(f.marked).toEqual(['t0', 't1', 't2']);
    expect(f.lines.at(-1)).toContain('Still waiting: 2');
  });

  it('stops at the first refused e-mail and leaves the rest unmarked', async () => {
    const f = fakeDeps(people, 2);
    const result = await run({ ...base, mode: 'send', limit: 100 }, f.deps);
    expect(result).toMatchObject({ sent: 2, failed: 1 });
    expect(f.marked).toEqual(['t0', 't1']);
  });
});
