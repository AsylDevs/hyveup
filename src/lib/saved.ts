import type { DealClaim } from '@/api/types';
import type { HyveEvent } from '@/data/events';

/**
 * The number next to the heart: the loaded count (which already includes this person's save when
 * `counted`), with their current choice counted once.
 */
export function likeCount(likes: number, liked: boolean, counted: boolean): number {
  return Math.max(0, likes - (counted ? 1 : 0)) + (liked ? 1 : 0);
}

/** Earliest first (date, then start time). */
export function byDate(a: Pick<HyveEvent, 'date' | 'start'>, b: Pick<HyveEvent, 'date' | 'start'>): number {
  return `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);
}

export type SavedVoucher = { claim: DealClaim; event: HyveEvent | undefined };

/**
 * What "Gespeichert" shows: the saved events (without hidden ones and blocked organizers) and the
 * claimed vouchers, both earliest first, plus the ids that still have to be loaded. Vouchers whose
 * event isn't loaded come last, newest claim first.
 */
export function savedLists(
  known: Record<string, HyveEvent | null | undefined>,
  liked: Record<string, boolean>,
  claims: Record<string, DealClaim>,
  hidden: Record<string, boolean>,
  blocked: Record<string, boolean>,
): { events: HyveEvent[]; vouchers: SavedVoucher[]; missing: string[] } {
  const likedIds = Object.keys(liked).filter((id) => liked[id]);
  const missing = [...new Set([...likedIds, ...Object.keys(claims)])].filter((id) => known[id] === undefined);
  const events = likedIds
    .map((id) => known[id])
    .filter((e): e is HyveEvent => !!e && !hidden[e.id] && !blocked[e.organizer.id])
    .sort(byDate);
  const vouchers = Object.values(claims)
    .map((claim) => ({ claim, event: known[claim.eventId] ?? undefined }))
    .sort((a, b) => {
      if (a.event && b.event) return byDate(a.event, b.event);
      if (a.event || b.event) return a.event ? -1 : 1;
      return b.claim.claimedAt.localeCompare(a.claim.claimedAt);
    });
  return { events, vouchers, missing };
}
