import { endsNextDay, isoDay, toDate } from '@/lib/schedule';

/**
 * Time-aware helpers for the event lists: which events are over, and the sample events moved to
 * the coming days so the demo (mock backend, hyveup.de until the switch) never shows old dates.
 * Dates are local "YYYY-MM-DD", times "HH:MM", like everywhere else in the app.
 */

type Timed = { date: string; start: string; end: string };

/** "2025-01-24" + 3 → "2025-01-27" (calendar days, local time). */
export function addDays(day: string, days: number) {
  const date = toDate(day, '12:00');
  date.setDate(date.getDate() + days);
  return isoDay(date);
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string) {
  return Math.round((toDate(to, '12:00').getTime() - toDate(from, '12:00').getTime()) / 86_400_000);
}

/** When an event is over: its end time (the next day when it runs past midnight), or the end of its day without one. */
export function endOf(event: Timed) {
  if (!event.end) return toDate(addDays(event.date, 1));
  return toDate(endsNextDay(event.start, event.end) ? addDays(event.date, 1) : event.date, event.end);
}

/** True once the event is over. */
export function hasEnded(event: Timed, now = new Date()) {
  return endOf(event).getTime() <= now.getTime();
}

/** The events that are not over yet. */
export function upcoming<T extends Timed>(list: T[], now = new Date()) {
  return list.filter((event) => !hasEnded(event, now));
}

/**
 * The sample events moved together so the earliest one is today: the days between them stay the
 * same (Friday, Saturday, Sunday in the design become today, tomorrow, the day after).
 */
export function rebaseSamples<T extends { date: string }>(list: T[], now = new Date()): T[] {
  if (!list.length) return list;
  const first = list.reduce((min, e) => (e.date < min ? e.date : min), list[0].date);
  const shift = daysBetween(first, isoDay(now));
  return shift === 0 ? list : list.map((e) => ({ ...e, date: addDays(e.date, shift) }));
}
