import { describe, expect, it } from '@jest/globals';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/** The landing page (marketing/landing/page.html) as build.py renders it for the given store links. */
function render(play = '', ios = '') {
  const code = [
    'import pathlib, sys',
    "sys.path.insert(0, 'marketing/landing')",
    'from build import render',
    "print(render(pathlib.Path('marketing/landing/page.html').read_text(), sys.argv[1], sys.argv[2]))",
  ].join('\n');
  return execFileSync('python3', ['-c', code, play, ios], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
}

const PLAY = 'https://play.google.com/store/apps/details?id=de.hyveup.app';
const IOS = 'https://apps.apple.com/de/app/hyve-up/id123';

describe('landing page: waitlist or beta', () => {
  it('asks guests onto the waitlist while there is no store link', () => {
    const html = render();
    expect(html).toContain('Auf die Warteliste');
    expect(html).toContain('id="role-gast" name="role" value="gast" checked');
    expect(html).not.toContain('Jetzt in der Beta');
    expect(html).not.toMatch(/<!--(if |else|end)/);
    expect(html).not.toContain('{{');
  });

  it('shows the beta with Google Play and the browser, iPhone later, and asks only organizers', () => {
    const html = render(PLAY);
    expect(html).toContain('Jetzt in der Beta: kostenlos für Android und im Browser, fürs iPhone bald.');
    expect(html).toContain(`href="${PLAY}"`);
    expect(html).not.toContain('apps.apple.com');
    expect(html).toContain('Im Browser öffnen');
    expect(html).toContain('<fieldset hidden>');
    expect(html).toContain('value="veranstalter" checked');
    expect(html).toContain('Ihre Events auf hyve up');
    expect(html).not.toContain('Auf die Warteliste');
    expect(html).not.toMatch(/<!--(if |else|end)/);
  });

  it('offers both stores once the App Store link is in', () => {
    const html = render(PLAY, IOS);
    expect(html).toContain('Jetzt in der Beta: kostenlos für iPhone und Android.');
    expect(html).toContain(`href="${IOS}"`);
    expect(html).toContain('Im App Store und bei Google Play');
  });

  it('keeps the unsubscribe and confirm links of the e-mails working in both versions', () => {
    for (const html of [render(), render(PLAY, IOS)]) {
      expect(html).toContain("params.get('abmelden')");
      expect(html).toContain("params.get('bestaetigen')");
      expect(html).toContain('id="wl-form"');
    }
  });

  it('is built for the links in stores.json', () => {
    const { play, appStore } = JSON.parse(readFileSync(path.join(__dirname, '../marketing/landing/stores.json'), 'utf8'));
    const hosted = readFileSync(path.join(__dirname, '../public/willkommen/index.html'), 'utf8');
    expect(hosted.includes('Jetzt in der Beta')).toBe(Boolean(play));
    expect(hosted.includes('apps.apple.com')).toBe(Boolean(play && appStore));
  });
});
