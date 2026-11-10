import { describe, expect, it } from '@jest/globals';

import { ApiError } from '@/api/types';
import { createWeekly, type CreatedByDate } from '@/lib/repeat';

const dates = ['2026-11-17', '2026-11-24', '2026-12-01'];

describe('createWeekly', () => {
  it('creates one event per date, in order', async () => {
    const calls: string[] = [];
    const ids = await createWeekly(dates, new Map(), async (date) => {
      calls.push(date);
      return { id: `e-${date}` };
    });
    expect(calls).toEqual(dates);
    expect(ids).toEqual(dates.map((d) => `e-${d}`));
  });

  it('passes the first error on unchanged when nothing was saved', async () => {
    const error = new ApiError('Keine Verbindung.', 'network');
    await expect(createWeekly(dates, new Map(), async () => Promise.reject(error))).rejects.toBe(error);
  });

  it('says how many exist when one fails half way, and a retry creates only the rest', async () => {
    const created: CreatedByDate = new Map();
    let fail = true;
    const calls: string[] = [];
    const create = async (date: string) => {
      calls.push(date);
      if (date === '2026-11-24' && fail) throw new ApiError('Keine Verbindung.', 'network');
      return { id: `e-${date}` };
    };
    await expect(createWeekly(dates, created, create)).rejects.toThrow(
      'Erstellt: 1 von 3 Events. Keine Verbindung. Tipp noch einmal, um die übrigen zu erstellen.',
    );
    fail = false;
    calls.length = 0;
    expect(await createWeekly(dates, created, create)).toEqual(dates.map((d) => `e-${d}`));
    expect(calls).toEqual(['2026-11-24', '2026-12-01']);
  });

  it('uses "Sie" for companies', async () => {
    let n = 0;
    const create = async (date: string) => {
      if (n++ > 0) throw new ApiError('Fehler.');
      return { id: date };
    };
    await expect(createWeekly(dates, new Map(), create, true)).rejects.toThrow('Tippen Sie noch einmal');
  });
});
