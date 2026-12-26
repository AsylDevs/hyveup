import { describe, expect, it } from '@jest/globals';

import { badgeDate, events, formatDate, priceFrom } from '@/data/events';
import { fittingFontSize, formatBirthday, normalizeTime, parsePrice, parseTimeRange, slug, timeRange, toIsoDate } from '@/lib/format';

describe('formatDate', () => {
  it('formats ISO dates the German way', () => {
    expect(formatDate('2025-01-25')).toBe('25.01.2025');
    expect(formatDate('2025-01-25', 'short')).toBe('25.01.');
  });
});

describe('badgeDate', () => {
  it('returns the day without a leading zero and the German month', () => {
    expect(badgeDate('2025-01-05')).toEqual({ day: '5', month: 'Jan' });
    expect(badgeDate('2025-03-25')).toEqual({ day: '25', month: 'März' });
  });
});

describe('priceFrom', () => {
  it('shows the cheapest price or "Gratis"', () => {
    const party = events.find((e) => e.id === 'the-party')!;
    expect(priceFrom(party)).toBe('5 €');
    const free = events.find((e) => e.prices.every((p) => p.amount === 0))!;
    expect(priceFrom(free)).toBe('Gratis');
    // No stated price: nothing to show (it was "Infinity €").
    expect(priceFrom({ prices: [] })).toBeNull();
  });
});

describe('formatBirthday', () => {
  it('adds the dots while typing', () => {
    expect(formatBirthday('0')).toBe('0');
    expect(formatBirthday('0102')).toBe('01.02');
    expect(formatBirthday('01021999')).toBe('01.02.1999');
    expect(formatBirthday('01.02.1999xx5')).toBe('01.02.1999');
  });
});

describe('toIsoDate', () => {
  it('accepts German dates', () => {
    expect(toIsoDate('29.01.2025')).toBe('2025-01-29');
    expect(toIsoDate(' 1.2.2026 ')).toBe('2026-02-01');
  });

  it('rejects incomplete or impossible dates', () => {
    expect(toIsoDate('29.01.')).toBeNull();
    expect(toIsoDate('31.02.2025')).toBeNull();
    expect(toIsoDate('2025-01-29')).toBeNull();
  });
});

describe('time parsing', () => {
  it('normalizes single times', () => {
    expect(normalizeTime('9')).toBe('09:00');
    expect(normalizeTime('18.30')).toBe('18:30');
    expect(normalizeTime('25:00')).toBeNull();
  });

  it('reads ranges with or without "Uhr"', () => {
    expect(parseTimeRange('18:00 Uhr - 22:00 Uhr')).toEqual(['18:00', '22:00']);
    expect(parseTimeRange('20 – 23:30')).toEqual(['20:00', '23:30']);
    expect(parseTimeRange('19:00')).toEqual(['19:00', '22:00']);
    expect(parseTimeRange('')).toEqual(['18:00', '22:00']);
  });
});

describe('parsePrice', () => {
  it('reads euro amounts', () => {
    expect(parsePrice('5 €')).toBe(5);
    expect(parsePrice('7,50')).toBe(7.5);
    expect(parsePrice('gratis')).toBe(0);
  });
});

describe('slug', () => {
  it('makes URL-friendly ids', () => {
    expect(slug('Jazz im Keller!')).toBe('jazz-im-keller');
    expect(slug('  Über   Party  ')).toBe('über-party');
    expect(slug('a'.repeat(40)).length).toBeLessThanOrEqual(32);
  });
});

describe('timeRange', () => {
  it('shows start and end', () => {
    expect(timeRange('20:00', '23:00')).toBe('20:00 - 23:00 Uhr');
  });
  it('shows only the start when there is no end time (partner events)', () => {
    expect(timeRange('20:30', '')).toBe('20:30 Uhr');
    expect(timeRange('20:30', null)).toBe('20:30 Uhr');
    expect(timeRange('20:30')).toBe('20:30 Uhr');
  });
});

describe('fittingFontSize', () => {
  it('keeps short names at full size and shrinks a long single word to fit one line', () => {
    expect(fittingFontSize('Substanz', 208, 30, 16)).toBe(30);
    expect(fittingFontSize('Club N!', 120, 30, 16)).toBe(30);
    const size = fittingFontSize('Glockenbachwerkstatt', 208, 30, 16);
    expect(size).toBe(17);
    expect('Glockenbachwerkstatt'.length * 0.6 * size).toBeLessThanOrEqual(208);
  });

  it('looks at the longest word, not the whole name, and never goes below the minimum', () => {
    expect(fittingFontSize('Heppel & Ettlich', 208, 30, 16)).toBe(30);
    expect(fittingFontSize('Kulturzentrum-Gemeinschaftshaus', 138, 30, 16)).toBe(16);
  });
});
