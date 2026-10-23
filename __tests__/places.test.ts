import { describe, expect, it, jest } from '@jest/globals';

import { parsePhoton, photonUrl, searchLocal, searchPlaces } from '@/lib/places';

const feature = (properties: Record<string, string>, coordinates: [number, number] = [11.5518, 48.1755]) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates },
  properties: { countrycode: 'DE', ...properties },
});

describe('photonUrl', () => {
  it('asks in German, near München, inside the area', () => {
    const url = photonUrl(' Türkenstraße 21 ');
    expect(url.startsWith('https://photon.komoot.io/api/?q=T%C3%BCrkenstra%C3%9Fe%2021&')).toBe(true);
    expect(url).toContain('lang=de');
    expect(url).toContain('lat=48.1374');
    expect(url).toContain('bbox=11.2%2C47.95%2C11.95%2C48.35');
  });
});

describe('parsePhoton', () => {
  it('reads a venue with its address and Stadtteil', () => {
    const [place] = parsePhoton({
      features: [
        feature({ name: 'Olympiapark', street: 'Spiridon-Louis-Ring', housenumber: '21', postcode: '80809', city: 'München', district: 'Milbertshofen', type: 'house', osm_key: 'leisure' }),
      ],
    });
    expect(place).toEqual({
      title: 'Olympiapark',
      name: 'Olympiapark',
      address: 'Spiridon-Louis-Ring 21, 80809 München',
      district: 'Milbertshofen',
      coordinate: { latitude: 48.1755, longitude: 11.5518 },
    });
  });

  it('reads a plain house address without a venue name', () => {
    const [place] = parsePhoton({
      features: [feature({ street: 'Türkenstraße', housenumber: '21', postcode: '80799', city: 'München', locality: 'Maxvorstadt', type: 'house', osm_key: 'place' }, [11.5772, 48.1501])],
    });
    expect(place.title).toBe('Türkenstraße 21');
    expect(place.name).toBeUndefined();
    expect(place.address).toBe('Türkenstraße 21, 80799 München');
    expect(place.district).toBe('Maxvorstadt');
  });

  it('reads a street and a town outside München', () => {
    const places = parsePhoton({
      features: [
        feature({ name: 'Leopoldstraße', postcode: '80802', city: 'München', type: 'street', osm_key: 'highway' }, [11.5868, 48.1622]),
        feature({ name: 'Apianstraße', postcode: '85774', city: 'Unterföhring', type: 'street', osm_key: 'highway' }, [11.64, 48.19]),
      ],
    });
    expect(places.map((p) => [p.title, p.address, p.district])).toEqual([
      ['Leopoldstraße', 'Leopoldstraße, 80802 München', 'München'],
      ['Apianstraße', 'Apianstraße, 85774 Unterföhring', 'Unterföhring'],
    ]);
    expect(places[0].name).toBeUndefined();
  });

  it('drops duplicates, places outside the area or abroad, and broken answers', () => {
    const club = feature({ name: 'Club', street: 'A-Straße', housenumber: '1', city: 'München', type: 'house', osm_key: 'amenity' }, [11.57, 48.13]);
    expect(
      parsePhoton({
        features: [club, club, feature({ name: 'Berlin', city: 'Berlin', type: 'city' }, [13.4, 52.5]), feature({ name: 'Salzburg', countrycode: 'AT', type: 'city' }, [11.9, 48.0]), { properties: {} }],
      }),
    ).toHaveLength(1);
    expect(parsePhoton(null)).toEqual([]);
    expect(parsePhoton({ features: 'nope' })).toEqual([]);
  });
});

describe('searchLocal', () => {
  it('finds sample venues by name, street or Stadtteil, with umlauts and "str."', () => {
    expect(searchLocal('olympia')[0]?.address).toBe('Spiridon-Louis-Ring 21, 80809 München');
    expect(searchLocal('Türkenstr. 21')[0]?.title).toBe('Creative Hub');
    expect(searchLocal('turkenstrasse')).toHaveLength(1);
    expect(searchLocal('schwabing').length).toBeGreaterThan(1);
    expect(searchLocal('xyz unbekannt')).toEqual([]);
  });
});

describe('searchPlaces', () => {
  const answer = { features: [feature({ name: 'Olympiapark', postcode: '80809', city: 'München', type: 'house', osm_key: 'leisure' })] };

  it('uses Photon when it answers', async () => {
    const urls: string[] = [];
    const result = await searchPlaces('Olympiapark', {
      fetchImpl: async (url) => {
        urls.push(url);
        return { ok: true, status: 200, json: async () => answer };
      },
    });
    expect(urls).toHaveLength(1);
    expect(result.offline).toBe(false);
    expect(result.places[0].title).toBe('Olympiapark');
  });

  it('falls back to the sample venues when Photon is down or refuses', async () => {
    const down = await searchPlaces('Olympiapark', { fetchImpl: async () => Promise.reject(new TypeError('Failed to fetch')) });
    expect(down.offline).toBe(true);
    expect(down.places[0].address).toBe('Spiridon-Louis-Ring 21, 80809 München');
    const refused = await searchPlaces('Olympiapark', { fetchImpl: async () => ({ ok: false, status: 429, json: async () => ({}) }) });
    expect(refused.offline).toBe(true);
  });

  it('does not search for fewer than three characters', async () => {
    const fetchImpl = jest.fn(async () => ({ ok: true, status: 200, json: async () => answer }));
    expect(await searchPlaces('Ol', { fetchImpl })).toEqual({ places: [], offline: false });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
