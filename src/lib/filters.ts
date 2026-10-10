import type { CategoryId } from '@/data/events';

/** Search filters from the filter sheet on the map and list. */
export type Filters = {
  city: string;
  categories: CategoryId[];
  /** ISO date, or null for all dates. */
  date: string | null;
  /** Price range in euros; the upper end at PRICE_MAX means "and more". */
  price: [number, number];
};

/** Upper end of the price slider. */
export const PRICE_MAX = 50;

export const defaultFilters: Filters = { city: 'München', categories: [], date: null, price: [0, PRICE_MAX] };

type Filterable = { category: CategoryId; date: string; prices: { amount: number }[] };

/** Cheapest price of an event (0 when it is free). */
export function lowestPrice(event: { prices: { amount: number }[] }) {
  return event.prices.length ? Math.min(...event.prices.map((p) => p.amount)) : 0;
}

/** Keeps the events that match the category, date and price filters. */
export function applyFilters<T extends Filterable>(list: T[], filters: Filters) {
  const [min, max] = filters.price;
  const upper = max >= PRICE_MAX ? Infinity : max;
  return list.filter((event) => {
    if (filters.categories.length && !filters.categories.includes(event.category)) return false;
    if (filters.date && event.date !== filters.date) return false;
    const price = lowestPrice(event);
    return price >= min && price <= upper;
  });
}
