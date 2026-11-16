import type { HyveEvent } from '@/data/events';

/** Saves and vouchers of one event (the own profile's numbers). */
export type CardStats = { saves: number; vouchers: number; savesWeek?: number; vouchersWeek?: number };

/** Totals over the listed events (the ones with numbers). */
export function sumStats(events: HyveEvent[], stats: Record<string, CardStats>) {
  let saves = 0;
  let vouchers = 0;
  let savesWeek = 0;
  let vouchersWeek = 0;
  let withDeal = false;
  for (const e of events) {
    const s = stats[e.id];
    if (!s) continue;
    saves += s.saves;
    vouchers += s.vouchers;
    savesWeek += s.savesWeek ?? 0;
    vouchersWeek += s.vouchersWeek ?? 0;
    withDeal ||= !!e.deal;
  }
  return { saves, vouchers, savesWeek, vouchersWeek, withDeal };
}

/** The lines above an own profile's events: the totals, then the last 7 days ("Sie" for companies, "du" for people). */
export function statsText({ saves, vouchers, savesWeek, vouchersWeek, withDeal }: ReturnType<typeof sumStats>, you = false) {
  const deal = (n: number) => (withDeal ? ` und ${n} Voucher geholt` : '');
  return [`${you ? 'Deine' : 'Ihre'} Events wurden ${saves}× gespeichert${deal(vouchers)}.`, `Letzte 7 Tage: ${savesWeek}× gespeichert${deal(vouchersWeek)}.`];
}
