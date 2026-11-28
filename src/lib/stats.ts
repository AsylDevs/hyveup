import type { HyveEvent } from '@/data/events';

/** Views, saves and vouchers of one event (the own profile's numbers). */
export type CardStats = { saves: number; vouchers: number; savesWeek?: number; vouchersWeek?: number; views?: number; viewsWeek?: number };

/** Totals over the listed events (the ones with numbers). */
export function sumStats(events: HyveEvent[], stats: Record<string, CardStats>) {
  let saves = 0;
  let vouchers = 0;
  let savesWeek = 0;
  let vouchersWeek = 0;
  let views = 0;
  let viewsWeek = 0;
  let withDeal = false;
  let withViews = false;
  for (const e of events) {
    const s = stats[e.id];
    if (!s) continue;
    saves += s.saves;
    vouchers += s.vouchers;
    savesWeek += s.savesWeek ?? 0;
    vouchersWeek += s.vouchersWeek ?? 0;
    views += s.views ?? 0;
    viewsWeek += s.viewsWeek ?? 0;
    withDeal ||= !!e.deal;
    withViews ||= s.views !== undefined;
  }
  return { saves, vouchers, savesWeek, vouchersWeek, views, viewsWeek, withDeal, withViews };
}

/** "120× aufgerufen, 4× gespeichert und 2 Voucher geholt" (views and vouchers only when known / with a deal). */
function numbers(views: number, saves: number, vouchers: number, withViews: boolean, withDeal: boolean) {
  const parts = [...(withViews ? [`${views}× aufgerufen`] : []), `${saves}× gespeichert`, ...(withDeal ? [`${vouchers} Voucher geholt`] : [])];
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} und ${parts[parts.length - 1]}` : parts[0];
}

/** The lines above an own profile's events: the totals, then the last 7 days ("Sie" for companies, "du" for people). */
export function statsText({ saves, vouchers, savesWeek, vouchersWeek, views, viewsWeek, withDeal, withViews }: ReturnType<typeof sumStats>, you = false) {
  return [
    `${you ? 'Deine' : 'Ihre'} Events wurden ${numbers(views, saves, vouchers, withViews, withDeal)}.`,
    `Letzte 7 Tage: ${numbers(viewsWeek, savesWeek, vouchersWeek, withViews, withDeal)}.`,
  ];
}
