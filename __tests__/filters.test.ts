import { describe, expect, it } from '@jest/globals';

import { events } from '@/data/events';
import { PRICE_MAX, applyFilters, defaultFilters, lowestPrice, type Filters } from '@/lib/filters';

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
    expect(result.every((e) => lowestPrice(e) <= 9)).toBe(true);
    expect(result.some((e) => e.id === 'the-concert')).toBe(false);
  });

  it('treats the top of the slider as "and more"', () => {
    const expensive = { ...events[0], id: 'vip', prices: [{ label: 'VIP', amount: PRICE_MAX + 100 }] };
    expect(applyFilters([expensive], { ...defaultFilters, price: [0, PRICE_MAX] })).toHaveLength(1);
    expect(applyFilters([expensive], { ...defaultFilters, price: [0, PRICE_MAX - 1] })).toHaveLength(0);
  });

  it('combines filters', () => {
    const result = withFilters({ categories: ['party'], date: '2025-01-25', price: [0, 6] });
    expect(result.map((e) => e.id)).toEqual(['the-party']);
  });
});

describe('lowestPrice', () => {
  it('is 0 for events without prices', () => {
    expect(lowestPrice({ prices: [] })).toBe(0);
  });
});
