import { categories, type CategoryId } from '@/data/events';

/** Search filters from the filter sheet on the map and list. */
export type Filters = {
  city: string;
  categories: CategoryId[];
  /** ISO date, or null for all dates. */
  date: string | null;
  /** Price range in euros; the upper end at PRICE_MAX means "and more". */
  price: [number, number];
  /** Words typed into "Suche" (empty: no search). Not saved across app starts. */
  query: string;
};

/** Upper end of the price slider. */
export const PRICE_MAX = 50;

export const defaultFilters: Filters = { city: 'München', categories: [], date: null, price: [0, PRICE_MAX], query: '' };

type Searchable = {
  title?: string;
  tagline?: string;
  venue?: string;
  district?: string;
  address?: string;
  organizer?: { name: string };
};
type Filterable = Searchable & { category: CategoryId; date: string; prices: { amount: number }[] };

/** Lower case without accents and "ß" as "ss", so "cafe" finds "Café" and "strasse" finds "Straße". */
export function foldText(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss');
}

/** The search words of a query (folded, at most 8). */
export function searchWords(query: string | undefined) {
  return foldText(query ?? '')
    .split(/[\s,;]+/)
    .filter(Boolean)
    .slice(0, 8);
}

/** True when every word occurs in the event's title, tagline, place, address, organizer or category. */
export function matchesSearch(event: Searchable & { category: CategoryId }, words: string[]) {
  if (!words.length) return true;
  const label = categories.find((c) => c.id === event.category)?.label ?? '';
  const haystack = foldText(
    [event.title, event.tagline, event.venue, event.district, event.address, event.organizer?.name, label].filter(Boolean).join(' '),
  );
  return words.every((word) => haystack.includes(word));
}

/** Cheapest price of an event: 0 when it is free, null when no price is stated. */
export function lowestPrice(event: { prices: { amount: number }[] }) {
  return event.prices.length ? Math.min(...event.prices.map((p) => p.amount)) : null;
}

/**
 * Keeps the events that match the search, category, date and price filters. Once the price slider
 * is moved, events without a stated price are left out: we can't say that they fit, and they are
 * not free either (`events_in_view()` in the database does the same).
 */
export function applyFilters<T extends Filterable>(list: T[], filters: Filters) {
  const [min, max] = filters.price;
  const upper = max >= PRICE_MAX ? Infinity : max;
  const anyPrice = min <= 0 && upper === Infinity;
  const words = searchWords(filters.query);
  return list.filter((event) => {
    if (!matchesSearch(event, words)) return false;
    if (filters.categories.length && !filters.categories.includes(event.category)) return false;
    if (filters.date && event.date !== filters.date) return false;
    if (anyPrice) return true;
    const price = lowestPrice(event);
    return price !== null && price >= min && price <= upper;
  });
}
