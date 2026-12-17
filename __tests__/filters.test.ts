import { describe, expect, it } from '@jest/globals';

import { events } from '@/data/events';
import { PRICE_MAX, applyFilters, defaultFilters, foldText, lowestPrice, matchesSearch, searchWords, type Filters } from '@/lib/filters';

const withFilters = (patch: Partial<Filters>) => applyFilters(events, { ...defaultFilters, ...patch });

describe('applyFilters', () => {
  it('keeps everything with the default filters', () => {
    expect(withFilters({})).toHaveLength(events.length);
  });

  it('filters by category', () => {
    const result = withFilters({ categories: ['party'] });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((e) => e.category === 'party')).toBe(true);
  });

  it('filters by date', () => {
    const result = withFilters({ date: '2025-01-26' });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((e) => e.date === '2025-01-26')).toBe(true);
  });

  it('filters by the cheapest price', () => {
    const result = withFilters({ price: [0, 9] });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((e) => lowestPrice(e)! <= 9)).toBe(true);
    expect(result.some((e) => e.id === 'the-concert')).toBe(false);
  });

  it('treats the top of the slider as "and more"', () => {
    const expensive = { ...events[0], id: 'vip', prices: [{ label: 'VIP', amount: PRICE_MAX + 100 }] };
    expect(applyFilters([expensive], { ...defaultFilters, price: [0, PRICE_MAX] })).toHaveLength(1);
    expect(applyFilters([expensive], { ...defaultFilters, price: [0, PRICE_MAX - 1] })).toHaveLength(0);
  });

  it('shows events without a stated price until the price slider is moved', () => {
    const open = { ...events[0], id: 'open', prices: [] };
    const ids = (price: [number, number]) => applyFilters([open], { ...defaultFilters, price });
    expect(ids([0, PRICE_MAX])).toHaveLength(1);
    expect(ids([0, 5])).toHaveLength(0);
    expect(ids([0, PRICE_MAX - 1])).toHaveLength(0);
    expect(ids([1, PRICE_MAX])).toHaveLength(0);
  });

  it('combines filters', () => {
    const result = withFilters({ categories: ['party'], date: '2025-01-25', price: [0, 6] });
    expect(result.map((e) => e.id)).toEqual(['the-party']);
  });
});

describe('lowestPrice', () => {
  it('is 0 for free events and null without a stated price', () => {
    expect(lowestPrice({ prices: [{ amount: 0 }, { amount: 10 }] })).toBe(0);
    expect(lowestPrice({ prices: [] })).toBeNull();
  });
});

describe('text search', () => {
  it('folds case, accents and ß', () => {
    expect(foldText('Café Straße ÜBER')).toBe('cafe strasse uber');
    expect(searchWords('  Club,  n!  ')).toEqual(['club', 'n!']);
    expect(searchWords(undefined)).toEqual([]);
  });

  it('finds events by title, place, organizer and category, every word', () => {
    const ids = (query: string) => withFilters({ query }).map((e) => e.id);
    expect(ids('')).toHaveLength(events.length);
    expect(ids('the party')).toContain('the-party');
    expect(ids('OLYMPIAPARK')).toEqual(['the-concert']);
    expect(ids('club n')).toEqual(expect.arrayContaining(['the-party']));
    expect(ids('party olympiapark')).toEqual([]);
    expect(ids('gibt es nicht')).toEqual([]);
    // Combined with the other filters.
    expect(withFilters({ query: 'the party', categories: ['bildung'] })).toEqual([]);
  });

  it('matches the category label and the organizer name', () => {
    const event = { title: 'Abend', category: 'musik' as const, organizer: { name: 'Sing Circle' } };
    expect(matchesSearch(event, searchWords('musik'))).toBe(true);
    expect(matchesSearch(event, searchWords('sing circle'))).toBe(true);
    expect(matchesSearch(event, searchWords('café'))).toBe(false);
    expect(matchesSearch({ title: 'Café Kosmos', category: 'kultur' as const }, searchWords('cafe'))).toBe(true);
  });
});
