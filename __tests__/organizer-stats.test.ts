import { describe, expect, it } from '@jest/globals';

import { statsText, sumStats } from '@/lib/stats';
import { events } from '@/data/events';

describe('statsText', () => {
  const party = events.find((e) => e.deal)!;
  const totals = sumStats([party], { [party.id]: { saves: 4, vouchers: 2, savesWeek: 1, vouchersWeek: 0 } });

  it('speaks to companies with "Sie"', () => {
    expect(statsText(totals)).toEqual(['Ihre Events wurden 4× gespeichert und 2 Voucher geholt.', 'Letzte 7 Tage: 1× gespeichert und 0 Voucher geholt.']);
  });

  it('speaks to people with "du" on their own events', () => {
    expect(statsText(totals, true)[0]).toBe('Deine Events wurden 4× gespeichert und 2 Voucher geholt.');
  });
});
