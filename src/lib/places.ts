/**
 * Address search for Erstelle: turns what someone types into places with coordinates.
 *
 * Uses Photon (komoot, servers in Germany, OpenStreetMap data, no key, made for search-as-you-type)
 * limited to München and the surrounding area. When Photon can't be reached, the venues of the
 * sample events are searched instead, so the form keeps working offline.
 */
import { events as sampleEvents } from '@/data/events';

export type LatLng = { latitude: number; longitude: number };

export type Place = {
  /** First line of a suggestion: the venue name, or the street and number. */
  title: string;
  /** Postal address saved with the event, e.g. "Türkenstraße 21, 80799 München". */
  address: string;
  /** The venue's name when the place is one (a club, a park), not just an address. */
  name?: string;
  /** Stadtteil (or town outside München) shown on event cards. */
  district: string;
  coordinate: LatLng;
};

export const PHOTON_URL = 'https://photon.komoot.io/api/';

/** München and the S-Bahn area around it (west, south, east, north). */
export const SEARCH_AREA = { west: 11.2, south: 47.95, east: 11.95, north: 48.35 };

/** Searches start from this many characters. */
export const MIN_QUERY = 3;

export class PlaceSearchUnavailable extends Error {}

export function photonUrl(query: string, limit = 6): string {
  const { west, south, east, north } = SEARCH_AREA;
  const params = [
    ['q', query.trim()],
    ['lang', 'de'],
    ['limit', String(limit)],
    // Results near the centre of München first.
    ['lat', '48.1374'],
    ['lon', '11.5755'],
    ['bbox', [west, south, east, north].join(',')],
  ];
  return PHOTON_URL + '?' + params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
}

type PhotonFeature = {
  geometry?: { type?: string; coordinates?: [number, number] };
  properties?: Record<string, string | undefined>;
};

const inArea = ({ latitude, longitude }: LatLng) =>
  latitude >= SEARCH_AREA.south && latitude <= SEARCH_AREA.north && longitude >= SEARCH_AREA.west && longitude <= SEARCH_AREA.east;

/** Turns Photon's GeoJSON answer into places, dropping duplicates and anything outside the area. */
export function parsePhoton(json: unknown): Place[] {
  const features = (json as { features?: PhotonFeature[] } | null)?.features;
  if (!Array.isArray(features)) return [];
  const seen = new Set<string>();
  const places: Place[] = [];
  for (const f of features) {
    const p = f.properties ?? {};
    const [longitude, latitude] = f.geometry?.coordinates ?? [];
    if (typeof latitude !== 'number' || typeof longitude !== 'number') continue;
    const coordinate = { latitude, longitude };
    if (!inArea(coordinate) || (p.countrycode && p.countrycode !== 'DE')) continue;
    const city = p.city ?? p.county ?? 'München';
    const isStreet = p.type === 'street' || p.osm_key === 'highway';
    const street = p.street ? (p.housenumber ? `${p.street} ${p.housenumber}` : p.street) : isStreet ? p.name : undefined;
    const name = p.name && p.name !== street && !isStreet && !['city', 'district', 'locality', 'county', 'state'].includes(p.type ?? '') ? p.name : undefined;
    const cityLine = [p.postcode, city].filter(Boolean).join(' ');
    const address = [street, cityLine].filter(Boolean).join(', ') || p.name || city;
    const key = `${name ?? ''}|${address}`;
    if (seen.has(key)) continue;
    seen.add(key);
    places.push({
      title: name ?? street ?? p.name ?? city,
      address,
      ...(name ? { name } : null),
      district: p.district ?? p.locality ?? city,
      coordinate,
    });
  }
  return places;
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/str\.?(?=\s|$)/g, 'strasse');

/** The sample events' venues, for when Photon can't be reached. */
function localCandidates(): Place[] {
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const e of sampleEvents) {
    const key = `${e.venue}|${e.address}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ title: e.venue, name: e.venue, address: e.address, district: e.district, coordinate: e.coordinate });
  }
  return out;
}

/** Offline search: every word must appear in the venue name or the address. */
export function searchLocal(query: string, limit = 6): Place[] {
  const words = fold(query).split(/[\s,]+/).filter(Boolean);
  if (!words.length) return [];
  return localCandidates()
    .filter((p) => {
      const text = fold(`${p.title} ${p.address} ${p.district}`);
      return words.every((w) => text.includes(w));
    })
    .slice(0, limit);
}

type Fetch = (url: string, init?: { signal?: AbortSignal; headers?: Record<string, string> }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/**
 * Searches Photon; throws `PlaceSearchUnavailable` when it can't be reached or answers with an
 * error (an aborted search rethrows the abort).
 */
export async function searchPhoton(query: string, { signal, fetchImpl = fetch as unknown as Fetch }: { signal?: AbortSignal; fetchImpl?: Fetch } = {}): Promise<Place[]> {
  let res;
  try {
    res = await fetchImpl(photonUrl(query), { signal, headers: { Accept: 'application/json' } });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new PlaceSearchUnavailable('Photon not reachable');
  }
  if (!res.ok) throw new PlaceSearchUnavailable(`Photon answered ${res.status}`);
  return parsePhoton(await res.json());
}

/**
 * Suggestions for the address field: Photon, or the sample venues when Photon is unreachable.
 * `offline` tells the form that the list comes from the fallback.
 */
export async function searchPlaces(query: string, options: { signal?: AbortSignal; fetchImpl?: Fetch } = {}): Promise<{ places: Place[]; offline: boolean }> {
  if (query.trim().length < MIN_QUERY) return { places: [], offline: false };
  try {
    return { places: await searchPhoton(query, options), offline: false };
  } catch (e) {
    if (!(e instanceof PlaceSearchUnavailable)) throw e;
    return { places: searchLocal(query), offline: true };
  }
}
