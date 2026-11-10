/**
 * Date and time of a new event (Erstelle): conversions for the pickers and the checks before
 * the event is created. Dates are local "YYYY-MM-DD", times "HH:MM" (24 h).
 */

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day of a Date as "YYYY-MM-DD". */
export function isoDay(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local time of a Date as "HH:MM". */
export function hhmmOf(date: Date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "2026-10-17" (+ optional "18:30") → local Date. */
export function toDate(day: string, time = '00:00') {
  const [y, m, d] = day.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h || 0, min || 0);
}

/** "2026-10-17" → "17.10.2026", the format the Erstelle field shows. */
export function germanDay(day: string) {
  const [y, m, d] = day.split('-');
  return `${d}.${m}.${y}`;
}

const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

/** Suggested end when only the start is picked: three hours later (past midnight wraps). */
export function suggestEnd(start: string, hours = 3) {
  const total = (minutes(start) + hours * 60) % (24 * 60);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** True when the event runs past midnight (the end time is earlier than the start). */
export function endsNextDay(start: string | null, end: string | null) {
  return !!start && !!end && minutes(end) < minutes(start);
}

/**
 * The date suggested for a copy of an event ("Als neues Event kopieren"): the same weekday one week
 * later, or the first such day from today on when that is already past. Weekly nights at a bar are
 * the usual reason to copy.
 */
export function nextWeekSameDay(day: string, now = new Date()) {
  const today = toDate(isoDay(now));
  const next = toDate(day);
  do next.setDate(next.getDate() + 7);
  while (next < today);
  return isoDay(next);
}

/** Most weeks a copy can be repeated for in one go ("Wöchentlich wiederholen"). */
export const MAX_REPEAT_WEEKS = 4;

/** `count` dates one week apart, starting with `first` ("YYYY-MM-DD"). */
export function weeklyDates(first: string, count: number) {
  return Array.from({ length: Math.max(1, count) }, (_, i) => {
    const day = toDate(first);
    day.setDate(day.getDate() + 7 * i);
    return isoDay(day);
  });
}

/** "17.11., 24.11. und 1.12." for the dates a weekly copy creates. */
export function shortDays(days: string[]) {
  const short = days.map((day) => {
    const [, m, d] = day.split('-').map(Number);
    return `${d}.${m}.`;
  });
  return short.length > 1 ? `${short.slice(0, -1).join(', ')} und ${short[short.length - 1]}` : short.join('');
}

/** How far ahead an event may be planned. */
export const MAX_YEARS_AHEAD = 2;

export type Schedule = { date: string | null; start: string | null; end: string | null };

/**
 * German message for the first problem with the date and times, or null when they are fine.
 * An end before the start means the event ends the next day (a party until 03:00).
 */
export function checkSchedule({ date, start, end }: Schedule, now = new Date()): string | null {
  if (!date) return 'Bitte wähle ein Datum.';
  const today = isoDay(now);
  if (date < today) return 'Das Datum liegt in der Vergangenheit. Bitte wähle heute oder einen späteren Tag.';
  const limit = new Date(now);
  limit.setFullYear(limit.getFullYear() + MAX_YEARS_AHEAD);
  if (date > isoDay(limit)) return 'Bitte wähle ein Datum innerhalb der nächsten zwei Jahre.';
  if (!start) return 'Bitte wähle, wann das Event beginnt.';
  if (!end) return 'Bitte wähle, wann das Event endet.';
  if (date === today && minutes(start) < minutes(hhmmOf(now))) return 'Die Startzeit ist heute schon vorbei.';
  if (start === end) return 'Beginn und Ende dürfen nicht gleich sein.';
  return null;
}
