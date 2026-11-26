import { describe, expect, it } from '@jest/globals';

import { legalPages } from '@/content/legal';

const text = (id: keyof typeof legalPages) =>
  legalPages[id].sections.map((s) => [s.heading, ...s.paragraphs].join('\n')).join('\n');

describe('legal pages', () => {
  it('has Impressum, Datenschutz and Nutzungsbedingungen with content', () => {
    expect(Object.keys(legalPages)).toEqual(['impressum', 'datenschutz', 'nutzungsbedingungen']);
    for (const page of Object.values(legalPages)) {
      expect(page.sections.length).toBeGreaterThan(3);
      for (const s of page.sections) expect(s.paragraphs.join('').trim()).not.toBe('');
    }
  });

  it('has no open placeholders on the live Impressum and Datenschutz pages', () => {
    // hyveup.de runs on real accounts since 2026-11-18, so "[Prüfen: …]" must not reach visitors.
    for (const id of ['impressum', 'datenschutz'] as const) {
      expect(text(id)).not.toMatch(/\[[^\]]*\]/);
      expect(legalPages[id].updated).not.toContain('Entwurf');
    }
  });

  it('names the provider in § 5 DDG and the supervisory authority', () => {
    expect(text('impressum')).toContain('§ 5 DDG');
    expect(text('datenschutz')).toContain('Bayerische Landesamt für Datenschutzaufsicht');
  });

  it('covers what the terms must say for the stores, the DSA and the P2B rules', () => {
    const terms = text('nutzungsbedingungen');
    expect(terms).toContain('Konto löschen'); // in-app deletion (App Store / Play Store)
    expect(terms).toContain('melde ihn uns'); // notice and action (DSA Art. 16)
    expect(terms).toContain('Begründung'); // statement of reasons (DSA Art. 17)
    expect(terms).toContain('15 Tage'); // notice of changes for organizers (P2B Art. 3)
    expect(terms).toContain('Reihenfolge der Events'); // ranking parameters (P2B Art. 5)
    expect(terms).toContain('mindestens 16 Jahre'); // same minimum age as the Datenschutz page
    expect(text('datenschutz')).toContain('ab 16 Jahren');
    expect(text('datenschutz')).toContain('Erinnerungen'); // local reminders for saved events
    expect(text('datenschutz')).toContain('Double-Opt-in'); // waitlist on the landing page
  });
});
