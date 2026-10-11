import { describe, expect, it } from '@jest/globals';

import { legalPages } from '@/content/legal';

describe('legal pages', () => {
  it('has Impressum and Datenschutz with content', () => {
    for (const page of Object.values(legalPages)) {
      expect(page.sections.length).toBeGreaterThan(3);
      for (const s of page.sections) expect(s.paragraphs.join('').trim()).not.toBe('');
    }
  });

  it('names the provider in § 5 DDG and the supervisory authority', () => {
    const text = (id: keyof typeof legalPages) =>
      legalPages[id].sections.map((s) => [s.heading, ...s.paragraphs].join('\n')).join('\n');
    expect(text('impressum')).toContain('§ 5 DDG');
    expect(text('datenschutz')).toContain('Bayerische Landesamt für Datenschutzaufsicht');
  });
});
